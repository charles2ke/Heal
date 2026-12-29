import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { searchJournal } from '../../assets/js/journal.js';
import { emptyData, normalizeData } from '../../assets/js/store.js';

const data = normalizeData({
  checkins: [
    { date: '2026-03-01', mood: 4, note: 'Family lunch at the café' },
    { date: '2026-03-02', mood: 3, note: '' },
  ],
  gratitude: [{ id: 'g', date: '2026-03-05', text: 'My family rang' }],
  kindness: [{ id: 'k', date: '2026-03-04', ideaId: null, text: 'Cooked lunch for a friend' }],
  pledges: [{ id: 'p', goal: 13, actionId: 'g13-plant-trees', text: 'Plant trees', createdAt: '2026-02-20', doneAt: '2026-03-06' }],
});
const texts = (options) => searchJournal(data, options).map((entry) => entry.text);

describe('journal search', () => {
  it('lists everything written, newest first, without empty notes', () => {
    assert.deepEqual(searchJournal(data).map((entry) => [entry.date, entry.type]), [
      ['2026-03-05', 'gratitude'],
      ['2026-03-04', 'kindness'],
      ['2026-03-01', 'note'],
      ['2026-02-20', 'pledge'],
    ]);
    assert.deepEqual(searchJournal(emptyData()), []);
  });

  it('finds every word in any order, whatever the case or accents', () => {
    assert.deepEqual(texts({ query: 'FAMILY' }), ['My family rang', 'Family lunch at the café']);
    assert.deepEqual(texts({ query: 'cafe  family' }), ['Family lunch at the café']);
    assert.deepEqual(texts({ query: 'holiday' }), []);
  });

  it('filters by kind of entry', () => {
    assert.deepEqual(texts({ query: 'lunch', type: 'kindness' }), ['Cooked lunch for a friend']);
    assert.deepEqual(texts({ type: 'pledge' }), ['Plant trees']);
  });
});
