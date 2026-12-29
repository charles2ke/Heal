// Everything Heal remembers lives in one versioned JSON document in this
// browser's localStorage. Every read, write and import goes through
// normalizeData(), so malformed or hand-edited data can never break a page.

import { isDateKey } from './dates.js';

export const STORAGE_KEY = 'heal:v2';
const LEGACY_STORAGE_KEY = 'heal:v1';
const MIGRATION_MARKER_KEY = 'heal:v2:migrated';
const MIGRATION_MARKER_VALUE = 'complete';
// Version 2 added sleep and settings. Version 1 data and files still load; an
// older Heal refuses a version 2 file rather than quietly losing its sleep log.
export const SCHEMA_VERSION = 2;

export const LIMITS = Object.freeze({
  note: 280,
  text: 200,
  entries: 5000,
  pledges: 200,
  gratitudePerDay: 3,
  goals: 17,
  sleepHours: 24,
  programmes: 20,
});

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const SLUG_PATTERN = /^[a-z0-9-]{1,64}$/;
const COUNTRY_PATTERN = /^[A-Z]{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// Choices rather than entries, kept in the same document so that exporting,
// importing and deleting cover them too.
export function defaultSettings() {
  return {
    country: null,
    countryExplicit: false,
    reminder: { enabled: false, time: '19:00', shownOn: null },
    programmes: [],
    programmeExplicit: [],
    display: { textSize: 'normal', motion: 'system', contrast: 'system' },
    displayExplicit: { textSize: false, motion: false, contrast: false },
    suggestionHiddenOn: null,
  };
}

export const DISPLAY_CHOICES = Object.freeze({
  textSize: ['normal', 'large', 'larger'],
  motion: ['system', 'reduce'],
  contrast: ['system', 'more'],
});

export function emptyData() {
  return { version: SCHEMA_VERSION, checkins: [], sleep: [], gratitude: [], kindness: [], pledges: [], settings: defaultSettings() };
}

export function setCountry(data, country) {
  return { ...data, settings: { ...data.settings, country, countryExplicit: true } };
}

export function makeId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  // randomUUID needs a secure context; getRandomValues does not.
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Single-line, trimmed text, cut on a character boundary so emoji survive.
export function cleanText(value, max) {
  if (typeof value !== 'string') return '';
  const text = value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  const chars = Array.from(text);
  return chars.length > max ? chars.slice(0, max).join('').trim() : text;
}

export function isSlug(value) {
  return typeof value === 'string' && SLUG_PATTERN.test(value);
}

export function isTime(value) {
  return typeof value === 'string' && TIME_PATTERN.test(value);
}

// Hours of sleep, in half hours.
export function isSleepHours(value) {
  return typeof value === 'number' && Number.isInteger(value * 2) && value >= 0 && value <= LIMITS.sleepHours;
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isIntegerBetween(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

// Keeps valid ids, generates missing ones and skips repeats of the same entry.
function withUniqueIds(seen) {
  return (item) => {
    const id = typeof item.id === 'string' && ID_PATTERN.test(item.id) ? item.id : makeId();
    if (seen.has(id)) return null;
    seen.add(id);
    return id;
  };
}

function byDate(a, b) {
  return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
}

function normalizeCheckins(list) {
  const latestByDate = new Map();
  for (const item of asArray(list)) {
    if (!isRecord(item) || !isDateKey(item.date) || !isIntegerBetween(item.mood, 1, 5)) continue;
    latestByDate.set(item.date, {
      date: item.date,
      mood: item.mood,
      note: cleanText(item.note, LIMITS.note),
    });
  }
  return [...latestByDate.values()].sort(byDate).slice(-LIMITS.entries);
}

// A night belongs to the day you woke up. Either part can be left out, but not both.
function normalizeSleep(list) {
  const latestByDate = new Map();
  for (const item of asArray(list)) {
    if (!isRecord(item) || !isDateKey(item.date)) continue;
    const quality = isIntegerBetween(item.quality, 1, 5) ? item.quality : null;
    const hours = isSleepHours(item.hours) ? item.hours : null;
    if (quality === null && hours === null) continue;
    latestByDate.set(item.date, { date: item.date, quality, hours });
  }
  return [...latestByDate.values()].sort(byDate).slice(-LIMITS.entries);
}

function normalizeGratitude(list) {
  const uniqueId = withUniqueIds(new Set());
  const perDay = new Map();
  const result = [];
  for (const item of asArray(list)) {
    if (!isRecord(item) || !isDateKey(item.date)) continue;
    const text = cleanText(item.text, LIMITS.text);
    const count = perDay.get(item.date) ?? 0;
    if (!text || count >= LIMITS.gratitudePerDay) continue;
    const id = uniqueId(item);
    if (!id) continue;
    perDay.set(item.date, count + 1);
    result.push({ id, date: item.date, text });
  }
  return result.sort(byDate).slice(-LIMITS.entries);
}

function normalizeKindness(list) {
  const uniqueId = withUniqueIds(new Set());
  const result = [];
  for (const item of asArray(list)) {
    if (!isRecord(item) || !isDateKey(item.date)) continue;
    const text = cleanText(item.text, LIMITS.text);
    if (!text) continue;
    const id = uniqueId(item);
    if (!id) continue;
    result.push({ id, date: item.date, ideaId: isSlug(item.ideaId) ? item.ideaId : null, text });
  }
  return result.sort(byDate).slice(-LIMITS.entries);
}

function normalizePledges(list) {
  const uniqueId = withUniqueIds(new Set());
  const actions = new Set();
  const result = [];
  for (const item of asArray(list)) {
    if (!isRecord(item) || !isSlug(item.actionId) || actions.has(item.actionId)) continue;
    if (!isIntegerBetween(item.goal, 1, LIMITS.goals) || !isDateKey(item.createdAt)) continue;
    const text = cleanText(item.text, LIMITS.text);
    if (!text) continue;
    const id = uniqueId(item);
    if (!id) continue;
    actions.add(item.actionId);
    const doneAt = isDateKey(item.doneAt) && item.doneAt >= item.createdAt ? item.doneAt : null;
    result.push({ id, goal: item.goal, actionId: item.actionId, text, createdAt: item.createdAt, doneAt });
    if (result.length === LIMITS.pledges) break;
  }
  return result;
}

function normalizeSettings(raw) {
  const source = isRecord(raw) ? raw : {};
  const defaults = defaultSettings();
  const reminder = isRecord(source.reminder) ? source.reminder : {};
  const display = isRecord(source.display) ? source.display : {};
  const displayExplicit = isRecord(source.displayExplicit) ? source.displayExplicit : {};
  const country = typeof source.country === 'string' && COUNTRY_PATTERN.test(source.country) ? source.country : null;
  const programmes = new Map();
  for (const item of asArray(source.programmes)) {
    if (!isRecord(item) || !isSlug(item.id) || !isDateKey(item.startedOn) || programmes.has(item.id)) continue;
    programmes.set(item.id, { id: item.id, startedOn: item.startedOn });
    if (programmes.size === LIMITS.programmes) break;
  }
  const programmeExplicit = new Set(programmes.keys());
  for (const id of asArray(source.programmeExplicit)) {
    if (programmeExplicit.size === LIMITS.programmes) break;
    if (isSlug(id)) programmeExplicit.add(id);
  }
  const choice = (name) => (DISPLAY_CHOICES[name].includes(display[name]) ? display[name] : defaults.display[name]);
  const explicitChoice = (name) => displayExplicit[name] === true || choice(name) !== defaults.display[name];
  return {
    country,
    countryExplicit: source.countryExplicit === true || country !== null,
    reminder: {
      enabled: reminder.enabled === true,
      time: isTime(reminder.time) ? reminder.time : defaults.reminder.time,
      shownOn: isDateKey(reminder.shownOn) ? reminder.shownOn : null,
    },
    programmes: [...programmes.values()],
    programmeExplicit: [...programmeExplicit],
    display: { textSize: choice('textSize'), motion: choice('motion'), contrast: choice('contrast') },
    displayExplicit: {
      textSize: explicitChoice('textSize'),
      motion: explicitChoice('motion'),
      contrast: explicitChoice('contrast'),
    },
    suggestionHiddenOn: isDateKey(source.suggestionHiddenOn) ? source.suggestionHiddenOn : null,
  };
}

export function normalizeData(raw) {
  const source = isRecord(raw) ? raw : {};
  return {
    version: SCHEMA_VERSION,
    checkins: normalizeCheckins(source.checkins),
    sleep: normalizeSleep(source.sleep),
    gratitude: normalizeGratitude(source.gratitude),
    kindness: normalizeKindness(source.kindness),
    pledges: normalizePledges(source.pledges),
    settings: normalizeSettings(source.settings),
  };
}

export function countEntries(data) {
  return data.checkins.length + data.sleep.length + data.gratitude.length + data.kindness.length + data.pledges.length;
}

// Returns localStorage if it can actually be written to. Some browsers expose
// it but throw on access (blocked cookies, some private modes).
export function browserStorage() {
  try {
    const storage = globalThis.localStorage;
    const probe = '__heal_probe__';
    storage.setItem(probe, probe);
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

export class Store {
  constructor(storage = browserStorage(), key = STORAGE_KEY, locks = globalThis.navigator?.locks) {
    this.storage = storage;
    this.key = key;
    this.locks = locks;
    // False when nothing can be saved, so pages can warn the user honestly.
    this.persistent = Boolean(storage);
    this.memory = emptyData();
    this.data = this.read();
  }

  read() {
    if (!this.storage || !this.persistent) return normalizeData(this.memory);
    try {
      const raw = this.storage.getItem(this.key);
      if (raw !== null) return raw ? normalizeData(JSON.parse(raw)) : emptyData();
      if (this.key !== STORAGE_KEY) return emptyData();
      if (this.storage.getItem(MIGRATION_MARKER_KEY) === MIGRATION_MARKER_VALUE) return emptyData();
      const legacy = this.storage.getItem(LEGACY_STORAGE_KEY);
      if (legacy === null) return emptyData();
      const migrated = normalizeData(JSON.parse(legacy));
      this.memory = migrated;
      try {
        this.storage.setItem(this.key, JSON.stringify(migrated));
        try {
          this.storage.setItem(MIGRATION_MARKER_KEY, MIGRATION_MARKER_VALUE);
        } catch {
          // The migrated document remains authoritative even if marking fails.
        }
      } catch {
        this.persistent = false;
      }
      return migrated;
    } catch {
      return emptyData();
    }
  }

  reload() {
    this.data = this.read();
    return this.data;
  }

  write(data) {
    this.memory = data;
    if (!this.storage) return false;
    try {
      this.storage.setItem(this.key, JSON.stringify(data));
      this.persistent = true;
      return true;
    } catch {
      this.persistent = false;
      return false;
    }
  }

  // Applies a change to the freshest saved copy while holding a cross-tab lock.
  update(change) {
    const apply = async () => {
      const next = normalizeData(await change(this.read()));
      this.data = next;
      return this.write(next);
    };
    if (this.locks?.request) return this.locks.request(`heal:${this.key}`, apply);
    if (!this.storage) return apply();
    return Promise.resolve().then(async () => {
      const next = normalizeData(await change(this.read()));
      this.memory = next;
      this.data = next;
      this.persistent = false;
      return false;
    });
  }

  replace(data) {
    return this.update(() => data);
  }

  clear() {
    const apply = () => {
      this.memory = emptyData();
      this.data = emptyData();
      if (!this.storage) return true;
      try {
        if (this.key === STORAGE_KEY) this.storage.setItem(MIGRATION_MARKER_KEY, MIGRATION_MARKER_VALUE);
        this.storage.removeItem(this.key);
        if (this.key === STORAGE_KEY) this.storage.removeItem(LEGACY_STORAGE_KEY);
        return true;
      } catch {
        return false;
      }
    };
    if (this.locks?.request) return this.locks.request(`heal:${this.key}`, apply);
    if (!this.storage) return Promise.resolve().then(apply);
    return Promise.resolve().then(() => {
      this.memory = emptyData();
      this.data = emptyData();
      this.persistent = false;
      return false;
    });
  }
}
