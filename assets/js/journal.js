// Searching everything you've written or logged. What you search for is never
// saved or put in the page's address.

import { cleanText } from './store.js';
import { MAX_QUERY, fold } from './world.js';

export const JOURNAL_TYPES = Object.freeze({
  note: 'Check-in note',
  gratitude: 'Good thing',
  kindness: 'Act of kindness',
  pledge: 'Pledge',
});

export const JOURNAL_PAGE = 10;

// Every written entry, newest first. A pledge belongs to the day it was made.
export function journalEntries(data) {
  const entries = [
    ...data.checkins.filter((checkin) => checkin.note).map((checkin) => ({ date: checkin.date, type: 'note', text: checkin.note })),
    ...data.gratitude.map((entry) => ({ date: entry.date, type: 'gratitude', text: entry.text })),
    ...data.kindness.map((act) => ({ date: act.date, type: 'kindness', text: act.text })),
    ...data.pledges.map((pledge) => ({ date: pledge.createdAt, type: 'pledge', text: pledge.text })),
  ];
  return entries.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

// Every word must appear, in any order, whatever the case or accents.
export function searchJournal(data, { query = '', type = 'all' } = {}) {
  const words = fold(cleanText(query, MAX_QUERY)).split(' ').filter(Boolean);
  return journalEntries(data).filter((entry) => {
    if (type !== 'all' && entry.type !== type) return false;
    const text = fold(entry.text);
    return words.every((word) => text.includes(word));
  });
}
