import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createSessionPlayer } from '../../assets/js/session-dialog.js';
import { SESSIONS, sessionFor, sessionLength, sessionSeconds, sessionStep, stepStart } from '../../assets/js/sessions.js';

describe('guided sessions', () => {
  it('each have a unique id and steps with words and time to follow them', () => {
    assert.equal(new Set(SESSIONS.map((session) => session.id)).size, SESSIONS.length);
    for (const { id, steps } of SESSIONS) {
      for (const step of steps) assert.ok(step.text.trim() && step.seconds >= 4, `${id}: ${step.text}`);
    }
  });

  it('move on with the time gone by, then end', () => {
    const calm = sessionFor('calm');
    assert.equal(sessionStep(calm, 0).index, 0);
    assert.equal(sessionStep(calm, 7_999).index, 0);
    assert.equal(sessionStep(calm, 8_000).index, 1);
    for (const index of calm.steps.keys()) assert.equal(sessionStep(calm, stepStart(calm, index)).index, index);
    assert.equal(sessionStep(calm, sessionSeconds(calm) * 1000), null);
  });

  it('say how long they take', () => {
    assert.equal(sessionLength(sessionFor('calm')), 'About 2 minutes');
    assert.equal(sessionLength(sessionFor('wind-down')), 'About 5 minutes');
  });

  it('reads the current prompt again when narration resumes after a pause', () => {
    const ids = [
      'session-dialog', 'session-title', 'session-text', 'session-progress',
      'session-pause', 'session-next', 'session-close', 'session-speech',
      'session-speech-label', 'session-support',
    ];
    const elements = Object.fromEntries(ids.map((id) => [id, {
      hidden: false,
      checked: id === 'session-speech',
      listeners: {},
      addEventListener(type, listener) { this.listeners[type] = listener; },
      setAttribute() {},
      removeAttribute() {},
      click() { this.listeners.click?.(); },
      change() { this.listeners.change?.(); },
      focus() {},
      showModal() { this.open = true; },
      close() {
        this.open = false;
        this.listeners.close?.();
      },
    }]));
    const globals = ['document', 'speechSynthesis', 'SpeechSynthesisUtterance', 'setInterval', 'clearInterval', 'performance'];
    const previous = new Map(globals.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
    const spoken = [];
    let clock = 0;
    let tick;
    const replace = (name, value) => Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    replace('document', { getElementById: (id) => elements[id] });
    replace('speechSynthesis', {
      getVoices: () => [{ localService: true, lang: 'en-GB' }],
      addEventListener() {},
      cancel() {},
      speak: (utterance) => spoken.push(utterance.text),
    });
    replace('SpeechSynthesisUtterance', class {
      constructor(text) { this.text = text; }
    });
    replace('setInterval', (callback) => {
      tick = callback;
      return 1;
    });
    replace('clearInterval', () => {});
    replace('performance', { now: () => clock });

    try {
      const player = createSessionPlayer();
      player.start(sessionFor('calm'));
      assert.equal(spoken.length, 1);
      clock = 7_900;
      elements['session-pause'].click();
      elements['session-pause'].click();
      assert.equal(spoken.length, 2);
      assert.equal(spoken[1], spoken[0]);
      clock = 15_899;
      tick();
      assert.equal(elements['session-text'].textContent, spoken[0]);
      clock = 15_900;
      tick();
      assert.equal(elements['session-text'].textContent, sessionFor('calm').steps[1].text);
      elements['session-close'].click();

      elements['session-speech'].checked = false;
      clock = 0;
      player.start(sessionFor('calm'));
      clock = 7_900;
      elements['session-pause'].click();
      elements['session-pause'].click();
      clock = 7_999;
      tick();
      assert.equal(elements['session-text'].textContent, sessionFor('calm').steps[0].text);
      clock = 8_000;
      tick();
      assert.equal(elements['session-text'].textContent, sessionFor('calm').steps[1].text);
      elements['session-close'].click();

      clock = 0;
      player.start(sessionFor('calm'));
      clock = 7_900;
      elements['session-pause'].click();
      const spokenBeforeNarrationToggle = spoken.length;
      elements['session-speech'].checked = true;
      elements['session-speech'].change();
      assert.equal(spoken.length, spokenBeforeNarrationToggle);
      elements['session-next'].click();
      assert.equal(elements['session-text'].textContent, sessionFor('calm').steps[1].text);
      assert.equal(spoken.length, spokenBeforeNarrationToggle);
      elements['session-pause'].click();
      assert.equal(spoken.length, spokenBeforeNarrationToggle + 1);
      assert.equal(spoken.at(-1), sessionFor('calm').steps[1].text);
      elements['session-pause'].click();
      const spokenBeforeNext = spoken.length;
      elements['session-next'].click();
      assert.equal(elements['session-text'].textContent, sessionFor('calm').steps[2].text);
      assert.equal(spoken.length, spokenBeforeNext);
      elements['session-pause'].click();
      assert.equal(spoken.length, spokenBeforeNext + 1);
      assert.equal(spoken.at(-1), sessionFor('calm').steps[2].text);
      elements['session-close'].click();

      const shortSession = { title: 'Short', steps: [{ text: 'First', seconds: 4 }] };
      const finished = 'Finished session.';
      player.start(shortSession, () => finished);
      const spokenBeforeRunningFinish = spoken.length;
      elements['session-next'].click();
      assert.equal(spoken.length, spokenBeforeRunningFinish + 1);
      assert.equal(spoken.at(-1), finished);
      elements['session-close'].click();

      player.start(shortSession, () => finished);
      elements['session-pause'].click();
      const spokenBeforePausedFinish = spoken.length;
      elements['session-next'].click();
      assert.equal(elements['session-text'].textContent, finished);
      assert.equal(spoken.length, spokenBeforePausedFinish);
      elements['session-speech'].checked = false;
      elements['session-speech'].change();
      elements['session-speech'].checked = true;
      elements['session-speech'].change();
      assert.equal(spoken.length, spokenBeforePausedFinish + 1);
      assert.equal(spoken.at(-1), finished);
      elements['session-close'].click();
    } finally {
      for (const [name, descriptor] of previous) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor);
        else delete globalThis[name];
      }
    }
  });
});
