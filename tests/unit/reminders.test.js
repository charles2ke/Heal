import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { calendarFile, createReminderCheck, reminderDue, setReminder } from '../../assets/js/reminders.js';
import { emptyData } from '../../assets/js/store.js';

const at = (time, day = 10) => new Date(2026, 2, day, ...time.split(':').map(Number));
const TODAY = '2026-03-10';
const reminding = (changes = {}) => setReminder(emptyData(), { enabled: true, time: '19:00', ...changes });
const checkedIn = (data) => ({ ...data, checkins: [{ date: TODAY, mood: 4, note: '' }] });

describe('when a reminder is due', () => {
  it('is only as the chosen time passes', () => {
    const data = reminding();
    assert.equal(reminderDue(data, at('18:59'), at('19:00')), true);
    assert.equal(reminderDue(data, at('18:00'), at('18:59')), false);
    assert.equal(reminderDue(data, at('19:00'), at('19:01')), false);
    // The device slept through it, on the same day.
    assert.equal(reminderDue(data, at('09:00'), at('21:00')), true);
  });

  it('is never when off, shown already or checked in', () => {
    assert.equal(reminderDue(emptyData(), at('18:59'), at('19:00')), false);
    assert.equal(reminderDue(reminding({ shownOn: TODAY }), at('18:59'), at('19:00')), false);
    assert.equal(reminderDue(checkedIn(reminding()), at('18:59'), at('19:00')), false);
  });
});

describe('checking for a reminder', () => {
  const setup = (data, permission = 'granted') => {
    const store = {
      data,
      read: () => store.data,
      update: async (change) => {
        store.data = change(store.data);
        return true;
      },
    };
    const shown = [];
    const check = createReminderCheck(store, async () => shown.push(1), () => permission);
    // The first look only sets the starting time.
    return { store, shown, check, begin: () => check(at('18:00')) };
  };

  it('shows one a day', async () => {
    const { store, shown, check, begin } = setup(reminding());
    await begin();
    assert.equal(await check(at('19:00')), true);
    assert.equal(await check(at('19:01')), false);
    assert.equal(store.data.settings.reminder.shownOn, TODAY);
    assert.equal(await check(at('19:00', 11)), true);
    assert.equal(shown.length, 2);
  });

  it('shows none without permission', async () => {
    const { shown, check, begin } = setup(reminding(), 'denied');
    await begin();
    await check(at('19:00'));
    assert.equal(shown.length, 0);
  });

  it('looks again at the latest data, in case of a check-in in another tab', async () => {
    const { store, shown, check, begin } = setup(reminding());
    await begin();
    const { update } = store;
    store.update = (change) => {
      store.data = checkedIn(store.data);
      return update(change);
    };
    assert.equal(await check(at('19:00')), false);
    assert.equal(shown.length, 0);
  });
});

describe('calendar file', () => {
  const lines = (options) => calendarFile({ time: '19:00', now: at('09:00'), url: 'https://example.org/heal/you.html', ...options }).split('\r\n');

  it('is a daily event with an alert, at the same local time everywhere', () => {
    const file = lines();
    for (const line of ['BEGIN:VCALENDAR', 'DTSTART:20260310T190000', 'RRULE:FREQ=DAILY', 'BEGIN:VALARM', 'TRIGGER:PT0M', 'END:VCALENDAR']) {
      assert.ok(file.includes(line), line);
    }
    assert.equal(file.at(-1), '');
    assert.ok(file.every((line) => line.length <= 75));
  });

  it("starts tomorrow once you've checked in or the time has gone", () => {
    assert.ok(lines({ checkedIn: true }).includes('DTSTART:20260311T190000'));
    assert.ok(lines({ now: at('19:00') }).includes('DTSTART:20260311T190000'));
  });
});
