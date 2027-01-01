import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { lastNDays } from '../../assets/js/dates.js';
import { emptyData, normalizeData } from '../../assets/js/store.js';
import { longTrend, monthComparison } from '../../assets/js/trends.js';

const TODAY = '2026-03-10';
const checkins = (moods) => normalizeData({ checkins: Object.entries(moods).map(([date, mood]) => ({ date, mood, note: '' })) });

describe('longer trends', () => {
  it('covers exactly 90 days in weeks, without gaps or overlaps', () => {
    const everyDay = lastNDays(120, TODAY);
    const { periods, checkins: count } = longTrend(checkins(Object.fromEntries(everyDay.map((date) => [date, 3]))), TODAY, '90');
    assert.equal(periods.length, 13);
    assert.deepEqual(periods.map((period) => period.checkins), [6, ...Array(12).fill(7)]);
    assert.equal(periods[0].start, everyDay.at(-90));
    assert.equal(periods.at(-1).end, TODAY);
    assert.equal(count, 90);
  });

  it('covers 12 months, ending with this one so far', () => {
    const { periods, start } = longTrend(checkins({ '2025-03-31': 1, '2025-04-01': 4, '2025-04-02': 4, '2025-04-30': 5 }), TODAY, '365');
    assert.equal(periods.length, 12);
    assert.equal(start, '2025-04-01');
    assert.deepEqual(periods[0], { start: '2025-04-01', end: '2025-04-30', checkins: 3, averageMood: 4.3 });
    assert.deepEqual(periods.at(-1), { start: '2026-03-01', end: TODAY, checkins: 0, averageMood: null });
  });

  it("doesn't average one or two check-ins, in a period or overall", () => {
    const trend = longTrend(checkins({ '2026-03-09': 1, '2026-03-10': 1 }), TODAY, '90');
    assert.equal(trend.checkins, 2);
    assert.equal(trend.averageMood, null);
    assert.equal(trend.periods.at(-1).averageMood, null);
    assert.equal(longTrend(emptyData(), TODAY, '365').averageMood, null);
  });
});

describe('month over month', () => {
  it('sets this month so far beside all of last month', () => {
    const data = {
      ...checkins({ '2026-01-31': 1, '2026-02-01': 2, '2026-02-10': 3, '2026-02-28': 4, '2026-03-01': 5, '2026-03-10': 5 }),
      sleep: ['2026-02-01', '2026-02-02', '2026-02-03'].map((date) => ({ date, quality: 4, hours: 7 })),
      kindness: [{ id: 'k', date: '2026-03-02', ideaId: null, text: 'helped' }],
    };
    const { current, previous } = monthComparison(data, TODAY);
    assert.deepEqual(current, { start: '2026-03-01', end: TODAY, days: 10, checkins: 2, averageMood: null, gratitude: 0, kindness: 1, sleep: { nights: 0, quality: null, hours: null } });
    assert.equal(previous.days, 28);
    assert.equal(previous.checkins, 3);
    assert.equal(previous.averageMood, 3);
    assert.deepEqual(previous.sleep, { nights: 3, quality: 4, hours: 7 });
  });

  it('looks back across a new year', () => {
    const { previous } = monthComparison(emptyData(), '2026-01-01');
    assert.equal(previous.start, '2025-12-01');
    assert.equal(previous.end, '2025-12-31');
  });
});
