// Longer views of your mood: the last 90 days a week at a time, the last 12
// months a month at a time, and this month beside the last one. A period with
// only a few check-ins says so rather than showing a misleading average.

import { addDays, addMonths, lastNDays, monthDays, monthOf } from './dates.js';
import { sleepAverages } from './sleep.js';
import { MIN_COMPARE_DAYS, averageMood } from './wellbeing.js';

export const TREND_RANGES = Object.freeze({
  30: { label: 'the last 30 days', unit: 'day' },
  90: { label: 'the last 90 days', unit: 'week' },
  365: { label: 'the last 12 months', unit: 'month' },
});

// An average, or null when it would rest on too few check-ins.
export function honestAverage(checkins) {
  return checkins.length < MIN_COMPARE_DAYS ? null : averageMood(checkins);
}

function between(list, start, end) {
  return list.filter((item) => item.date >= start && item.date <= end);
}

function period(data, start, end) {
  const checkins = between(data.checkins, start, end);
  return { start, end, checkins: checkins.length, averageMood: honestAverage(checkins) };
}

// 90 isn't a whole number of weeks, so the first of the 13 periods is 6 days.
function weeks(data, today) {
  const days = lastNDays(90, today);
  const periods = [];
  for (let end = today; end >= days[0]; end = addDays(end, -7)) {
    const start = addDays(end, -6);
    periods.unshift(period(data, start < days[0] ? days[0] : start, end));
  }
  return periods;
}

function months(data, today) {
  const month = monthOf(today);
  return Array.from({ length: 12 }, (_, index) => {
    const days = monthDays(addMonths(month, index - 11));
    return period(data, days[0], days.at(-1) > today ? today : days.at(-1));
  });
}

// Weekly periods for 90 days, or monthly ones for a year, oldest first.
export function longTrend(data, today, range) {
  const periods = Number(range) === 365 ? months(data, today) : weeks(data, today);
  const { start } = periods[0];
  return { periods, start, ...period(data, start, today) };
}

function monthTotals(data, start, end) {
  const checkins = between(data.checkins, start, end);
  return {
    start,
    end,
    days: Number(end.slice(8)),
    checkins: checkins.length,
    averageMood: honestAverage(checkins),
    gratitude: between(data.gratitude, start, end).length,
    kindness: between(data.kindness, start, end).length,
    sleep: sleepAverages(between(data.sleep, start, end)),
  };
}

// This month up to today, and all of the month before.
export function monthComparison(data, today) {
  const last = monthDays(addMonths(monthOf(today), -1));
  return {
    current: monthTotals(data, `${monthOf(today)}-01`, today),
    previous: monthTotals(data, last[0], last.at(-1)),
  };
}
