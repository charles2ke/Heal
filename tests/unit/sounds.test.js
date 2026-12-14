import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isSlug } from '../../assets/js/store.js';
import { LOOP_FADE_SECONDS, NOISE_SECONDS, SOUNDS, SoundPlayer, loopable, makeNoise, noiseSamples, soundFor, volumeGain } from '../../assets/js/sounds.js';

// The same "random" numbers every time, so the tests are repeatable.
function seededRandom(seed = 1) {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

// How alike neighbouring samples are: near 0 for white noise, near 1 for deep noise.
function smoothness(samples) {
  let together = 0;
  let squares = 0;
  for (let index = 1; index < samples.length; index++) {
    together += samples[index] * samples[index - 1];
    squares += samples[index] * samples[index];
  }
  return together / squares;
}

describe('sounds', () => {
  it('has sounds with unique slugs, a label, a description and something to play', () => {
    const ids = new Set(SOUNDS.map((sound) => sound.id));
    assert.equal(ids.size, SOUNDS.length);
    for (const sound of SOUNDS) {
      assert.ok(isSlug(sound.id), sound.id);
      assert.ok(sound.label && sound.description && sound.emoji, sound.id);
      assert.ok(sound.level > 0 && sound.level <= 1, sound.id);
      assert.ok(Boolean(sound.noise) !== Boolean(sound.tones), sound.id);
      if (sound.noise) assert.ok(['white', 'pink', 'brown'].includes(sound.noise) && sound.filters.length > 0, sound.id);
    }
    assert.equal(soundFor('rain').label, 'Rain');
    assert.equal(soundFor('nope'), null);
  });

  it('makes noise that fits between -1 and 1', () => {
    for (const kind of ['white', 'pink', 'brown']) {
      const samples = makeNoise(kind, 10_000, seededRandom());
      const peak = Math.max(...samples.map(Math.abs));
      assert.ok(Math.abs(peak - 0.9) < 1e-6, kind);
    }
  });

  it('makes pink and brown noise deeper than white noise', () => {
    const white = smoothness(makeNoise('white', 20_000, seededRandom()));
    const pink = smoothness(makeNoise('pink', 20_000, seededRandom()));
    const brown = smoothness(makeNoise('brown', 20_000, seededRandom()));
    assert.ok(Math.abs(white) < 0.05, `white ${white}`);
    assert.ok(pink > white + 0.3, `pink ${pink}`);
    assert.ok(brown > 0.95, `brown ${brown}`);
  });

  it('fades the end of a loop into its start', () => {
    const samples = Float32Array.from({ length: 10 }, (_, index) => index);
    const looped = loopable(samples, 4);
    assert.equal(looped.length, 6);
    // Starts where the cut-off end began, then blends into the original start.
    assert.deepEqual([...looped], [6, 7 * 0.75 + 0.25, 8 * 0.5 + 2 * 0.5, 9 * 0.25 + 3 * 0.75, 4, 5]);
    // So the last sample leads straight on to the first.
    assert.equal(looped[0] - looped.at(-1), 1);
  });

  it('makes a few seconds of looping noise', () => {
    const samples = noiseSamples('pink', 1000, seededRandom());
    assert.equal(samples.length, NOISE_SECONDS * 1000);
    assert.ok(LOOP_FADE_SECONDS < NOISE_SECONDS);
  });

  it('turns the volume slider into an even-sounding gain', () => {
    assert.equal(volumeGain(0), 0);
    assert.equal(volumeGain(50), 0.25);
    assert.equal(volumeGain(100), 1);
    assert.equal(volumeGain(150), 1);
    assert.equal(volumeGain(-5), 0);
    assert.equal(volumeGain('nope'), 0);
  });

  it('knows when the browser has no Web Audio', () => {
    assert.equal(new SoundPlayer(undefined).supported, false);
    assert.equal(new SoundPlayer(class {}).supported, true);
    assert.equal(new SoundPlayer(class {}).playing, null);
  });
});
