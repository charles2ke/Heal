import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { canShareProgramme, leaveProgramme, programmeFor, programmeProgress, programmeShare, startProgramme } from '../../assets/js/programmes.js';
import { emptyData } from '../../assets/js/store.js';

const programme = programmeFor('kindness-7');
const act = (day, text = 'helped') => ({ id: `k${day}${text}`, date: `2026-03-${String(day).padStart(2, '0')}`, ideaId: null, text });

describe('programmes', () => {
  it('count days since the start, once each, and forgive missed ones', () => {
    const data = { ...startProgramme(emptyData(), programme.id, '2026-03-02'), kindness: [act(1), act(2), act(2, 'again'), act(5)] };
    assert.deepEqual(programmeProgress(data, programme, '2026-03-06'), { startedOn: '2026-03-02', done: 2, complete: false, doneToday: false });
    assert.equal(programmeProgress(data, programme, '2026-03-05').doneToday, true);
  });

  it('finish, and can be started again or left', () => {
    const data = { ...startProgramme(emptyData(), programme.id, '2026-03-01'), kindness: [1, 2, 3, 4, 5, 6, 7, 8].map((day) => act(day)) };
    assert.deepEqual(programmeProgress(data, programme, '2026-03-08'), { startedOn: '2026-03-01', done: 7, complete: true, doneToday: true });
    const again = startProgramme(data, programme.id, '2026-03-08');
    assert.equal(again.settings.programmes.length, 1);
    assert.equal(programmeProgress(again, programme, '2026-03-08').done, 1);
    const left = leaveProgramme(data, programme.id);
    assert.equal(programmeProgress(left, programme, '2026-03-08'), null);
    assert.equal(left.kindness.length, 8);
    assert.deepEqual(left.settings.programmeExplicit, [programme.id]);
  });

  it('share only the count, and only for kindness', () => {
    assert.equal(canShareProgramme(programme), true);
    assert.equal(canShareProgramme(programmeFor('gratitude-14')), false);
    assert.deepEqual(programmeShare(programme, { done: 3, complete: false }, 'https://example.org/'), {
      title: '7 days of kindness',
      text: "I've done 3 of 7 days of kindness with Heal. Want to join me?",
      url: 'https://example.org/',
    });
  });
});
