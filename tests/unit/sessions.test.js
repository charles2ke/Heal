import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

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
});
