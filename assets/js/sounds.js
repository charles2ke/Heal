// Soothing sounds, made in the browser with the Web Audio API. There are no
// audio files to download, so they work offline too, and nothing is saved.

// Each noise sound loops a few seconds of noise, faded into itself so the loop
// can't be heard.
export const NOISE_SECONDS = 8;
export const LOOP_FADE_SECONDS = 0.5;
const FADE_SECONDS = 1.5;

export const SOUNDS = Object.freeze([
  {
    id: 'rain',
    label: 'Rain',
    emoji: '🌧️',
    description: 'Steady, gentle rainfall.',
    noise: 'pink',
    filters: [
      { type: 'highpass', frequency: 400 },
      { type: 'lowpass', frequency: 7000 },
    ],
    level: 0.5,
  },
  {
    id: 'waves',
    label: 'Ocean waves',
    emoji: '🌊',
    description: 'Waves rolling in and out, about every 10 seconds.',
    noise: 'brown',
    filters: [{ type: 'lowpass', frequency: 900 }],
    swell: { seconds: 10, depth: 0.9 },
    level: 0.9,
  },
  {
    id: 'wind',
    label: 'Wind',
    emoji: '🍃',
    description: 'A soft breeze that rises and falls.',
    noise: 'pink',
    filters: [{ type: 'bandpass', frequency: 500, q: 0.7 }],
    sweep: { seconds: 14, range: 300 },
    level: 0.8,
  },
  {
    id: 'hum',
    label: 'Gentle hum',
    emoji: '🎶',
    description: 'A low, warm hum that slowly breathes.',
    tones: [110, 165, 220],
    swell: { seconds: 12, depth: 0.4 },
    level: 0.25,
  },
]);

export function soundFor(id) {
  return SOUNDS.find((sound) => sound.id === id) ?? null;
}

// Noise of the given colour: white (all pitches), pink (softer, like rain) or
// brown (deeper, like distant surf), scaled to fit between -1 and 1.
export function makeNoise(kind, length, random = Math.random) {
  const samples = new Float32Array(length);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let last = 0;
  for (let index = 0; index < length; index++) {
    const white = random() * 2 - 1;
    if (kind === 'pink') {
      // Paul Kellet's economy pink noise filter.
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      samples[index] = b0 + b1 + b2 + white * 0.1848;
    } else if (kind === 'brown') {
      last = (last + 0.02 * white) / 1.02;
      samples[index] = last;
    } else {
      samples[index] = white;
    }
  }
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  if (peak > 0) for (let index = 0; index < length; index++) samples[index] = (samples[index] / peak) * 0.9;
  return samples;
}

// Shortens the samples by `fade` and fades their end into their start, so that
// playing them in a loop has no click or jump where the loop begins again.
export function loopable(samples, fade) {
  const length = samples.length - fade;
  const looped = samples.slice(0, length);
  for (let index = 0; index < fade; index++) {
    const mix = index / fade;
    looped[index] = samples[index] * mix + samples[length + index] * (1 - mix);
  }
  return looped;
}

export function noiseSamples(kind, sampleRate, random = Math.random) {
  const fade = Math.round(LOOP_FADE_SECONDS * sampleRate);
  return loopable(makeNoise(kind, Math.round(NOISE_SECONDS * sampleRate) + fade, random), fade);
}

// Turns the volume slider (0 to 100) into a gain, so that it sounds even.
export function volumeGain(percent) {
  const level = Math.min(Math.max(Number(percent) || 0, 0), 100) / 100;
  return level * level;
}

// Plays one sound at a time, fading in and out gently.
export class SoundPlayer {
  constructor(AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
    this.AudioContextClass = AudioContextClass;
    this.context = null;
    this.master = null;
    this.current = null;
    this.buffers = new Map();
    this.volume = 1;
  }

  get supported() {
    return typeof this.AudioContextClass === 'function';
  }

  get playing() {
    return this.current?.sound ?? null;
  }

  setVolume(gain) {
    this.volume = gain;
    if (this.master) this.master.gain.setTargetAtTime(gain, this.context.currentTime, 0.05);
  }

  // Browsers only allow sound after a click or key press. Calling this from one
  // lets a sound start later by itself, such as at the end of a guided session.
  prepare() {
    if (!this.context) {
      this.context = new this.AudioContextClass();
      this.master = this.context.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') this.context.resume().catch(() => {});
  }

  play(sound) {
    this.prepare();
    this.stop();
    const { context } = this;
    const now = context.currentTime;
    const output = context.createGain();
    output.gain.setValueAtTime(0, now);
    output.gain.setTargetAtTime(sound.level, now, FADE_SECONDS / 3);
    output.connect(this.master);
    const sources = sound.tones ? this.tones(sound, output) : this.noise(sound, output);
    for (const source of sources) source.start(now);
    this.current = { sound, output, sources };
  }

  stop() {
    if (!this.current) return;
    const { output, sources } = this.current;
    this.current = null;
    const now = this.context.currentTime;
    output.gain.cancelScheduledValues(now);
    output.gain.setValueAtTime(output.gain.value, now);
    output.gain.setTargetAtTime(0, now, FADE_SECONDS / 6);
    for (const source of sources) source.stop(now + FADE_SECONDS);
    setTimeout(() => output.disconnect(), FADE_SECONDS * 1000 + 100);
  }

  // A slow rise and fall in loudness, like waves or breathing.
  swell(swell, output) {
    const { context } = this;
    const gain = context.createGain();
    gain.gain.value = 1 - swell.depth / 2;
    const lfo = context.createOscillator();
    lfo.frequency.value = 1 / swell.seconds;
    const depth = context.createGain();
    depth.gain.value = swell.depth / 2;
    lfo.connect(depth).connect(gain.gain);
    gain.connect(output);
    return { input: gain, sources: [lfo] };
  }

  noise(sound, output) {
    const { context } = this;
    let buffer = this.buffers.get(sound.noise);
    if (!buffer) {
      const samples = noiseSamples(sound.noise, context.sampleRate);
      buffer = context.createBuffer(1, samples.length, context.sampleRate);
      buffer.copyToChannel(samples, 0);
      this.buffers.set(sound.noise, buffer);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const sources = [source];

    const filters = sound.filters.map(({ type, frequency, q }) => {
      const filter = context.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = frequency;
      if (q) filter.Q.value = q;
      return filter;
    });
    let node = source;
    for (const filter of filters) node = node.connect(filter);

    if (sound.sweep) {
      const lfo = context.createOscillator();
      lfo.frequency.value = 1 / sound.sweep.seconds;
      const range = context.createGain();
      range.gain.value = sound.sweep.range;
      lfo.connect(range).connect(filters[0].frequency);
      sources.push(lfo);
    }
    if (sound.swell) {
      const swell = this.swell(sound.swell, output);
      node.connect(swell.input);
      sources.push(...swell.sources);
    } else node.connect(output);
    return sources;
  }

  tones(sound, output) {
    const { context } = this;
    const swell = sound.swell ? this.swell(sound.swell, output) : { input: output, sources: [] };
    const oscillators = sound.tones.map((frequency) => {
      const oscillator = context.createOscillator();
      oscillator.frequency.value = frequency;
      const gain = context.createGain();
      gain.gain.value = 1 / sound.tones.length;
      oscillator.connect(gain).connect(swell.input);
      return oscillator;
    });
    return [...oscillators, ...swell.sources];
  }
}
