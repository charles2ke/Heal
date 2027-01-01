import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { calendarFile, createReminderCheck, reminderDue, setReminder } from '../../assets/js/reminders.js';
import { emptyData, STORAGE_KEY, Store } from '../../assets/js/store.js';

const at = (time, day = 10) => new Date(2026, 2, day, ...time.split(':').map(Number));
const TODAY = '2026-03-10';
const reminding = (changes = {}) => setReminder(emptyData(), { enabled: true, time: '19:00', ...changes });
const checkedIn = (data) => ({ ...data, checkins: [{ date: TODAY, mood: 4, note: '' }] });

class MemoryStorage {
  constructor() {
    this.items = new Map();
  }
  getItem(key) {
    return this.items.get(key) ?? null;
  }
  setItem(key, value) {
    this.items.set(key, String(value));
  }
}

class SerialLocks {
  constructor() {
    this.queues = new Map();
  }
  request(name, work) {
    const previous = this.queues.get(name) ?? Promise.resolve();
    let release;
    const current = new Promise((resolve) => { release = resolve; });
    const queue = previous.then(() => current);
    this.queues.set(name, queue);
    return previous.then(work).finally(() => {
      release();
      if (this.queues.get(name) === queue) this.queues.delete(name);
    });
  }
}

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
    let locked = false;
    const store = {
      data,
      read: () => store.data,
      locks: {
        request: async (_name, work) => {
          locked = true;
          try {
            return await work();
          } finally {
            locked = false;
          }
        },
      },
      update: (change) => store.locks.request('test', async () => {
        store.data = await change(store.data);
        return true;
      }),
    };
    const shown = [];
    const check = createReminderCheck(store, async () => {
      assert.equal(locked, true, 'notification delivery stays within the cross-tab lock');
      shown.push(1);
    }, () => permission);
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
    store.update = (change) => update((data) => change(checkedIn(data)));
    assert.equal(await check(at('19:00')), false);
    assert.equal(shown.length, 0);
  });

  it('rechecks the due time against the latest settings under the lock', async () => {
    const { store, shown, check, begin } = setup(reminding());
    await begin();
    const { update } = store;
    store.update = (change) => update((data) => change(setReminder(data, { time: '20:00' })));
    assert.equal(await check(at('19:00')), false);
    assert.equal(shown.length, 0);
    assert.equal(store.data.settings.reminder.shownOn, null);
  });

  it('retries a failed delivery on the next check and shows it only once', async () => {
    const { store } = setup(reminding());
    let attempts = 0;
    const check = createReminderCheck(store, async () => {
      attempts += 1;
      if (attempts === 1) throw new Error('notification refused');
    }, () => 'granted');
    await check(at('18:59'));
    assert.equal(await check(at('19:00')), false);
    assert.equal(store.data.settings.reminder.shownOn, null);
    assert.equal(await check(at('19:01')), true);
    assert.equal(await check(at('19:02')), false);
    assert.equal(attempts, 2);
    assert.equal(store.data.settings.reminder.shownOn, TODAY);
  });

  it('rechecks current eligibility and time before retrying a failed delivery', async () => {
    for (const change of [
      (data) => setReminder(data, { enabled: false }),
      (data) => setReminder(data, { time: '18:30' }),
      checkedIn,
    ]) {
      const { store } = setup(reminding());
      let attempts = 0;
      const check = createReminderCheck(store, async () => {
        attempts += 1;
        throw new Error('notification refused');
      }, () => 'granted');
      await check(at('18:59'));
      assert.equal(await check(at('19:00')), false);
      const { update } = store;
      store.update = (callback) => update((data) => callback(change(data)));
      assert.equal(await check(at('19:01')), false);
      assert.equal(attempts, 1);
      assert.equal(store.data.settings.reminder.shownOn, null);
    }
  });

  it('waits for a newly chosen later time after a failed delivery', async () => {
    const { store } = setup(reminding());
    let attempts = 0;
    const check = createReminderCheck(store, async () => {
      attempts += 1;
      if (attempts === 1) throw new Error('notification refused');
    }, () => 'granted');
    await check(at('18:59'));
    assert.equal(await check(at('19:00')), false);
    await store.update((data) => setReminder(data, { time: '20:00' }));
    assert.equal(await check(at('19:01')), false);
    assert.equal(await check(at('20:00')), true);
    assert.equal(attempts, 2);
  });

  it('serializes overlapping checks so a failed delivery can be retried once', async () => {
    const storage = new MemoryStorage();
    const locks = new SerialLocks();
    const store = new Store(storage, STORAGE_KEY, locks);
    assert.equal(await store.update(() => reminding()), true);
    let startDelivery;
    const deliveryStarted = new Promise((resolve) => { startDelivery = resolve; });
    let releaseDelivery;
    const deliveryGate = new Promise((resolve) => { releaseDelivery = resolve; });
    let attempts = 0;
    const check = createReminderCheck(store, async () => {
      attempts += 1;
      if (attempts === 1) {
        startDelivery();
        await deliveryGate;
        throw new Error('notification refused');
      }
    }, () => 'granted');
    await check(at('18:59'));
    const first = check(at('19:00'));
    await deliveryStarted;
    const second = check(at('19:01'));
    const third = check(at('19:02'));
    releaseDelivery();
    assert.deepEqual(await Promise.all([first, second, third]), [false, true, false]);
    assert.equal(attempts, 2);
    assert.equal(store.read().settings.reminder.shownOn, TODAY);
  });

  it('does not deliver when cross-tab locks are unavailable', async () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify(reminding()));
    const store = new Store(storage, STORAGE_KEY, null);
    const shown = [];
    const check = createReminderCheck(store, async () => shown.push(1), () => 'granted');
    await check(at('18:00'));
    assert.equal(await check(at('19:00')), false);
    assert.equal(shown.length, 0);
  });

  it('serializes eligibility and delivery across real Store instances', async () => {
    const storage = new MemoryStorage();
    const locks = new SerialLocks();
    const seed = new Store(storage, STORAGE_KEY, locks);
    assert.equal(await seed.update(() => reminding()), true);
    const firstStore = new Store(storage, STORAGE_KEY, locks);
    const secondStore = new Store(storage, STORAGE_KEY, locks);
    let startDelivery;
    const deliveryStarted = new Promise((resolve) => { startDelivery = resolve; });
    let releaseDelivery;
    const deliveryGate = new Promise((resolve) => { releaseDelivery = resolve; });
    let delivered = 0;
    const firstCheck = createReminderCheck(firstStore, async () => {
      delivered += 1;
      startDelivery();
      await deliveryGate;
    }, () => 'granted');
    const secondCheck = createReminderCheck(secondStore, async () => { delivered += 1; }, () => 'granted');
    await firstCheck(at('18:00'));
    await secondCheck(at('18:00'));

    const first = firstCheck(at('19:00'));
    await deliveryStarted;
    const second = secondCheck(at('19:00'));
    releaseDelivery();
    assert.deepEqual(await Promise.all([first, second]), [true, false]);
    assert.equal(delivered, 1);
    assert.equal(new Store(storage, STORAGE_KEY, locks).data.settings.reminder.shownOn, TODAY);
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
