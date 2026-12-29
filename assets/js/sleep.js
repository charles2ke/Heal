// Last night's sleep, noted alongside a check-in, and how your mood compares
// after different nights. A night belongs to the day you woke up. Heal only
// shows what you recorded: it never says how much sleep you should get.

import { lastNDays } from './dates.js';
import { isSleepHours } from './store.js';
import { MIN_COMPARE_DAYS, compareMoods } from './wellbeing.js';

export const SLEEP_QUALITIES = Object.freeze([
  { value: 1, label: 'Very poor' },
  { value: 2, label: 'Poor' },
  { value: 3, label: 'Okay' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Very good' },
]);

export const GOOD_SLEEP = 4;
export const SLEEP_DAYS = 30;

export function sleepQualityFor(value) {
  return SLEEP_QUALITIES.find((quality) => quality.value === value) ?? null;
}

export function sleepFor(data, date) {
  return data.sleep.find((night) => night.date === date) ?? null;
}

// One entry per night. Clearing both parts removes it.
export function setSleep(data, { date, quality = null, hours = null }) {
  const others = data.sleep.filter((night) => night.date !== date);
  return { ...data, sleep: quality === null && hours === null ? others : [...others, { date, quality, hours }] };
}

// Reads the hours field: null when it's blank, NaN when it isn't usable.
export function parseHours(text) {
  if (!text.trim()) return null;
  const hours = Number(text);
  return isSleepHours(hours) ? hours : NaN;
}

function average(values) {
  if (values.length < MIN_COMPARE_DAYS) return null;
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
}

const known = (nights, key) => nights.map((night) => night[key]).filter((value) => value !== null);

// Averages for the given nights. Each is null with too few nights to mean much.
export function sleepAverages(nights) {
  return { nights: nights.length, quality: average(known(nights, 'quality')), hours: average(known(nights, 'hours')) };
}

export function sleepSummary(data, today, count = SLEEP_DAYS) {
  const days = new Set(lastNDays(count, today));
  return sleepAverages(data.sleep.filter((night) => days.has(night.date)));
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

// Your mood after nights you called good against other nights, and after nights
// at least as long as your own usual one against shorter nights. Each is null
// until there are enough days with both a mood and a night on each side.
export function sleepMoodComparisons(data) {
  const compare = (nights, isOn) => {
    const recorded = new Set(nights.map((night) => night.date));
    const checkins = data.checkins.filter((checkin) => recorded.has(checkin.date));
    return compareMoods(checkins, new Set(nights.filter(isOn).map((night) => night.date)));
  };
  const rated = data.sleep.filter((night) => night.quality !== null);
  const checkinDates = new Set(data.checkins.map((checkin) => checkin.date));
  const timed = data.sleep.filter((night) => night.hours !== null && checkinDates.has(night.date));
  const usualHours = timed.length ? median(timed.map((night) => night.hours)) : null;
  const hours = timed.length ? compare(timed, (night) => night.hours >= usualHours) : null;
  return {
    quality: compare(rated, (night) => night.quality >= GOOD_SLEEP),
    hours: hours && { ...hours, usualHours },
  };
}
