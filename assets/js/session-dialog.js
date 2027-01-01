// Plays a guided session in a dialog: one prompt at a time, which can be
// paused, skipped or stopped, and read aloud by a voice on this device.

import { sessionSeconds, sessionStep, stepStart } from './sessions.js';

const FINISHED = 'Well done for taking this time. Notice how you feel now.';

// Only voices that live on this device, so nothing is sent away to be spoken.
function localVoice() {
  const voices = globalThis.speechSynthesis?.getVoices() ?? [];
  return voices.find((voice) => voice.localService && voice.lang.toLowerCase().startsWith('en')) ?? null;
}

export function createSessionPlayer() {
  const dialog = document.getElementById('session-dialog');
  const title = document.getElementById('session-title');
  const text = document.getElementById('session-text');
  const progress = document.getElementById('session-progress');
  const pauseButton = document.getElementById('session-pause');
  const nextButton = document.getElementById('session-next');
  const closeButton = document.getElementById('session-close');
  const speech = document.getElementById('session-speech');
  const speechLabel = document.getElementById('session-speech-label');

  let session = null;
  let onFinish = null;
  let timer = null;
  // Time gone by before the last pause or skip, and when it was last resumed.
  let elapsed = 0;
  let resumedAt = 0;
  let shownIndex = -1;
  let wakeLock = null;
  let notice = '';

  const elapsedNow = () => elapsed + (timer ? performance.now() - resumedAt : 0);

  const showSpeechChoice = () => {
    speechLabel.hidden = !localVoice();
  };
  // Browsers can list their voices a moment after the page loads.
  globalThis.speechSynthesis?.addEventListener?.('voiceschanged', showSpeechChoice);
  showSpeechChoice();

  const hush = () => globalThis.speechSynthesis?.cancel();

  function speak(words) {
    const voice = localVoice();
    if (!speech.checked || !voice) return;
    hush();
    const utterance = new SpeechSynthesisUtterance(words);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.85;
    globalThis.speechSynthesis.speak(utterance);
  }

  // Keeps the screen on, where the browser can, so the session isn't cut short.
  async function keepAwake() {
    try {
      const lock = await navigator.wakeLock?.request('screen');
      if (!timer) lock?.release();
      else {
        wakeLock?.release();
        wakeLock = lock ?? null;
      }
    } catch {
      // Not allowed right now, such as on low battery. The session still works.
    }
  }

  function letSleep() {
    wakeLock?.release().catch(() => {});
    wakeLock = null;
  }

  function stopClock() {
    elapsed = elapsedNow();
    clearInterval(timer);
    timer = null;
    letSleep();
  }

  function finish() {
    const wasRunning = Boolean(timer);
    stopClock();
    session = null;
    const words = onFinish?.() ?? FINISHED;
    text.textContent = words;
    progress.textContent = 'Finished';
    pauseButton.hidden = true;
    nextButton.hidden = true;
    closeButton.textContent = 'Done';
    closeButton.focus();
    if (wasRunning) speak(words);
  }

  function tick() {
    const now = sessionStep(session, elapsedNow());
    if (!now) {
      finish();
      return;
    }
    if (now.index === shownIndex) return;
    shownIndex = now.index;
    text.textContent = now.step.text;
    progress.textContent = `Step ${now.index + 1} of ${session.steps.length}${notice ? `. ${notice}` : ''}`;
    if (timer) speak(now.step.text);
  }

  function resume() {
    const replayNarration = speech.checked && Boolean(localVoice());
    if (replayNarration && shownIndex >= 0) elapsed = stepStart(session, shownIndex);
    resumedAt = performance.now();
    timer = setInterval(tick, 200);
    pauseButton.textContent = 'Pause';
    keepAwake();
    if (replayNarration) shownIndex = -1;
    tick();
  }

  function start(chosen, whenFinished = null, startNotice = '') {
    if (dialog.open) return;
    session = chosen;
    onFinish = whenFinished;
    notice = startNotice;
    elapsed = 0;
    shownIndex = -1;
    title.textContent = chosen.title;
    text.textContent = '';
    progress.textContent = notice;
    if (notice) dialog.setAttribute('aria-describedby', 'session-progress');
    else dialog.removeAttribute('aria-describedby');
    pauseButton.hidden = false;
    nextButton.hidden = false;
    closeButton.textContent = 'Stop';
    showSpeechChoice();
    dialog.showModal();
    resume();
  }

  pauseButton.addEventListener('click', () => {
    if (timer) {
      stopClock();
      hush();
      pauseButton.textContent = 'Resume';
    } else resume();
  });

  nextButton.addEventListener('click', () => {
    const next = shownIndex + 1;
    elapsed = next < session.steps.length ? stepStart(session, next) : sessionSeconds(session) * 1000;
    resumedAt = performance.now();
    tick();
  });

  speech.addEventListener('change', () => {
    if (speech.checked) {
      if (timer || (!session && dialog.open)) speak(text.textContent);
    } else hush();
  });

  closeButton.addEventListener('click', () => dialog.close());
  document.getElementById('session-support').addEventListener('click', () => dialog.close());
  // Also reached by pressing Escape.
  dialog.addEventListener('close', () => {
    if (timer) stopClock();
    session = null;
    hush();
  });

  return { start };
}
