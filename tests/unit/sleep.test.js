import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseHours, setSleep, sleepFor, sleepMoodComparisons, sleepSummary } from '../../assets/js/sleep.js';
import { emptyData, normalizeData } from '../../assets/js/store.js';

const day = (number) => `2026-03-${String(number).padStart(2, '0')}`;
const nights = (list) => list.map(([quality, hours], index) => ({ date: day(index + 1), quality, hours }));
const moods = (list) => list.map((mood, index) => ({ date: day(index + 1), mood, note: '' }));

describe('noting sleep', () => {
  it('keeps one entry a night, and removes it when both parts are cleared', () => {
    let data = setSleep(emptyData(), { date: day(1), quality: 3 });
    data = setSleep(data, { date: day(1), quality: 4, hours: 7.5 });
    assert.deepEqual(data.sleep, [{ date: day(1), quality: 4, hours: 7.5 }]);
    assert.deepEqual(sleepFor(data, day(1)), { date: day(1), quality: 4, hours: 7.5 });
    assert.deepEqual(setSleep(data, { date: day(1) }).sleep, []);
  });

  it('reads hours to the nearest half, and rejects anything else', () => {
    assert.equal(parseHours(' '), null);
    assert.equal(parseHours('7.5'), 7.5);
    assert.equal(parseHours('0'), 0);
    for (const text of ['7.2', '25', '-1', 'eight']) assert.ok(Number.isNaN(parseHours(text)), text);
  });
});

describe('sleep summary', () => {
  it('gives no average from one or two nights', () => {
    const data = normalizeData({ sleep: nights([[5, 8], [1, 4]]) });
    assert.deepEqual(sleepSummary(data, day(10)), { nights: 2, quality: null, hours: null });
  });

  it('averages quality and hours separately, as either can be missing', () => {
    const data = normalizeData({ sleep: nights([[5, 8], [4, null], [3, 7]]) });
    assert.deepEqual(sleepSummary(data, day(10)), { nights: 3, quality: 4, hours: null });
  });

  it('leaves out nights before the last 30 days', () => {
    const data = normalizeData({ sleep: [{ date: '2026-01-01', quality: 1, hours: 2 }, ...nights([[4, 8], [4, 8], [4, 8]])] });
    assert.deepEqual(sleepSummary(data, day(10)), { nights: 3, quality: 4, hours: 8 });
  });
});

describe('sleep and mood', () => {
  it('compares moods after good and other nights, and longer and shorter ones', () => {
    const data = normalizeData({
      sleep: nights([[5, 8], [4, 8], [4, 9], [2, 5], [1, 6], [3, 6]]),
      checkins: moods([5, 4, 5, 2, 1, 3]),
    });
    const { quality, hours } = sleepMoodComparisons(data);
    assert.deepEqual(quality, { on: { days: 3, averageMood: 4.7 }, other: { days: 3, averageMood: 2 } });
    assert.deepEqual(hours, { ...quality, usualHours: 7 });
  });

  it('needs at least 3 days on each side, with both a mood and a night', () => {
    const sleep = nights([[5, 8], [4, 8], [4, 9], [2, 5], [1, 6], [3, 6]]);
    assert.deepEqual(sleepMoodComparisons(normalizeData({ sleep, checkins: moods([5, 4, 5, 2, 1]) })), { quality: null, hours: null });
    assert.deepEqual(sleepMoodComparisons(emptyData()), { quality: null, hours: null });
  });

  it('has nothing to compare when every night is the same length', () => {
    const data = normalizeData({ sleep: nights(Array(8).fill([null, 8])), checkins: moods(Array(8).fill(4)) });
    assert.deepEqual(sleepMoodComparisons(data), { quality: null, hours: null });
  });
});
