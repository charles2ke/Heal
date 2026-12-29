import { readFile } from 'node:fs/promises';

import { NOW, STORAGE_KEY, TODAY, daysAgo, demoData, expect, savedData, seed, test } from './fixtures.js';

async function checkIn(page, mood) {
  await page.locator('.mood-options label', { hasText: mood }).click();
  await page.locator('#checkin-submit').click();
}

test.describe('sleep', () => {
  async function saveNightInOtherTab(other, night) {
    await other.evaluate(
      ([key, value]) => {
        const data = JSON.parse(localStorage.getItem(key));
        data.sleep = [...data.sleep.filter(({ date }) => date !== value.date), value];
        localStorage.setItem(key, JSON.stringify(data));
      },
      [STORAGE_KEY, night],
    );
  }

  for (const initialSleep of [[], [{ date: TODAY, quality: 2, hours: 5 }]]) {
    test(`a mood-only save preserves another tab's sleep with ${initialSleep.length ? 'stale' : 'blank'} sleep fields`, async ({ page, context }) => {
      await seed(page, { checkins: [{ date: TODAY, mood: 3, note: '' }], sleep: initialSleep });
      await page.goto('/you.html');
      await page.getByLabel('Anything on your mind?').fill('A new note');
      const other = await context.newPage();
      await other.goto('/index.html');
      const night = { date: TODAY, quality: 4, hours: 7.5 };
      await saveNightInOtherTab(other, night);

      await expect(page.getByLabel('Hours slept')).toHaveValue(initialSleep.length ? '5' : '');
      await checkIn(page, 'Good');
      await expect(page.locator('#checkin-status')).toContainText('updated');
      expect((await savedData(page)).sleep).toEqual([night]);
      expect((await savedData(page)).checkins).toEqual([{ date: TODAY, mood: 4, note: 'A new note' }]);
      await other.close();
    });
  }

  test('explicit sleep edits win, but later mood-only saves preserve another tab’s sleep', async ({ page, context }) => {
    await seed(page, { checkins: [{ date: TODAY, mood: 3, note: '' }], sleep: [{ date: TODAY, quality: 2, hours: 5 }] });
    await page.goto('/you.html');
    await page.getByLabel('Sleep quality').selectOption('Good');
    await page.getByLabel('Hours slept').fill('7.5');
    const other = await context.newPage();
    await other.goto('/index.html');
    await saveNightInOtherTab(other, { date: TODAY, quality: 5, hours: 9 });
    await checkIn(page, 'Good');
    await expect.poll(async () => (await savedData(page)).sleep).toEqual([{ date: TODAY, quality: 4, hours: 7.5 }]);

    await page.getByLabel('Sleep quality').selectOption('Not saying');
    await page.getByLabel('Hours slept').fill('');
    await saveNightInOtherTab(other, { date: TODAY, quality: 5, hours: 8 });
    await page.locator('#checkin-submit').click();
    await expect.poll(async () => (await savedData(page)).sleep).toEqual([]);

    const night = { date: TODAY, quality: 3, hours: 6 };
    await saveNightInOtherTab(other, night);
    await checkIn(page, 'Great');
    await expect.poll(async () => (await savedData(page)).checkins[0].mood).toBe(5);
    expect((await savedData(page)).sleep).toEqual([night]);
    await other.close();
  });

  test('loading another day or reloading resets unsaved sleep edits', async ({ page, context }) => {
    const yesterday = daysAgo(1);
    await seed(page, {
      checkins: [{ date: TODAY, mood: 3, note: '' }, { date: yesterday, mood: 3, note: '' }],
      sleep: [{ date: TODAY, quality: 2, hours: 5 }],
    });
    await page.goto('/you.html');
    await page.getByLabel('Hours slept').fill('8');
    await page.getByLabel('Check in for').selectOption(yesterday);
    const other = await context.newPage();
    await other.goto('/index.html');
    const lastNight = { date: yesterday, quality: 4, hours: 7 };
    await saveNightInOtherTab(other, lastNight);
    await checkIn(page, 'Good');
    await expect.poll(async () => (await savedData(page)).checkins.find(({ date }) => date === yesterday).mood).toBe(4);
    expect((await savedData(page)).sleep).toEqual(expect.arrayContaining([lastNight]));

    await page.getByLabel('Check in for').selectOption(TODAY);
    await expect(page.getByLabel('Hours slept')).toHaveValue('5');
    await page.getByLabel('Hours slept').fill('8');
    await page.reload();
    await expect(page.getByLabel('Hours slept')).toHaveValue('5');
    const night = { date: TODAY, quality: 5, hours: 9 };
    await saveNightInOtherTab(other, night);
    await checkIn(page, 'Great');
    await expect.poll(async () => (await savedData(page)).checkins.find(({ date }) => date === TODAY).mood).toBe(5);
    expect((await savedData(page)).sleep).toEqual(expect.arrayContaining([lastNight, night]));
    await other.close();
  });

  test('is saved with a check-in, and can be cleared', async ({ page }) => {
    await page.goto('/you.html');
    await page.getByLabel('Sleep quality').selectOption('Good');
    await page.getByLabel('Hours slept').fill('7.5');
    await checkIn(page, 'Good');
    await expect(page.locator('#checkin-status')).toContainText('Check-in saved');
    expect((await savedData(page)).sleep).toEqual([{ date: TODAY, quality: 4, hours: 7.5 }]);

    await page.reload();
    await expect(page.getByLabel('Hours slept')).toHaveValue('7.5');
    await page.getByLabel('Sleep quality').selectOption('Not saying');
    await page.getByLabel('Hours slept').fill('');
    await page.locator('#checkin-submit').click();
    await expect.poll(async () => (await savedData(page)).sleep).toEqual([]);
  });

  test("doesn't save hours that make no sense", async ({ page }) => {
    await page.goto('/you.html');
    await page.getByLabel('Hours slept').fill('30');
    await checkIn(page, 'Good');
    await expect(page.getByLabel('Hours slept')).toBeFocused();
    expect(await savedData(page)).toBeNull();
  });
});

test.describe('suggestion', () => {
  test('follows a low check-in, says why, and can be hidden for the day', async ({ page }) => {
    await page.goto('/you.html');
    const suggestion = page.locator('#suggestion');
    await checkIn(page, 'Good');
    await expect(page.locator('#checkin-status')).toContainText('saved');
    await expect(suggestion).toBeHidden();

    await checkIn(page, 'Struggling');
    await expect(suggestion).toContainText('You checked in as “Struggling” today');
    await expect(suggestion.getByRole('link', { name: 'Ground yourself' })).toBeVisible();
    await expect(page.locator('#support-nudge')).toBeVisible();

    await suggestion.getByRole('button', { name: 'Hide suggestions for today' }).click();
    await expect(suggestion).toBeHidden();
    await page.reload();
    await expect(page.locator('#support-nudge')).toBeVisible();
    await expect(suggestion).toBeHidden();
  });
});

test.describe('guided sessions', () => {
  test.use({ fixedTime: false });

  async function openPaused(page, path) {
    await page.clock.install({ time: NOW });
    await page.goto(path);
    await page.clock.pauseAt(new Date(NOW.getTime() + 60_000));
  }

  test('go one step at a time, and can be paused, skipped and stopped', async ({ page }) => {
    await openPaused(page, '/you.html');
    await page.getByRole('button', { name: 'Calm down now' }).click();
    const dialog = page.getByRole('dialog', { name: 'Calm down now' });
    await expect(dialog).toContainText("You're here, and that's enough.");
    await page.clock.runFor(8_200);
    await expect(dialog).toContainText('Step 2 of 15');

    await dialog.getByRole('button', { name: 'Pause' }).click();
    await page.clock.runFor(60_000);
    await expect(dialog).toContainText('Step 2 of 15');
    await dialog.getByRole('button', { name: 'Next' }).click();
    await expect(dialog).toContainText('Step 3 of 15');
    await dialog.getByRole('button', { name: 'Resume' }).click();
    await page.clock.runFor(10_200);
    await expect(dialog).toContainText('Step 4 of 15');

    await dialog.getByRole('button', { name: 'Stop' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Calm down now' })).toBeFocused();
  });

  test('start in one tap from the home page', async ({ page }) => {
    await openPaused(page, '/index.html');
    await page.getByRole('link', { name: 'Calm down now' }).click();
    await expect(page.getByRole('dialog', { name: 'Calm down now' })).toBeVisible();
    expect(new URL(page.url()).hash).toBe('');
  });

  test('wind down into a sound that stops by itself', async ({ page }) => {
    await openPaused(page, '/you.html');
    await page.getByLabel('Then play').selectOption('Ocean waves');
    await page.getByRole('button', { name: 'Wind down' }).click();
    const dialog = page.getByRole('dialog', { name: 'Wind-down: relax your body' });
    await expect(dialog).toContainText('Lie down and get comfortable.');
    await page.clock.runFor(305_000);
    await expect(dialog).toContainText('Sleep well. Playing Ocean waves. It will stop after 30 minutes.');
    await dialog.getByRole('button', { name: 'Done' }).click();
    const waves = page.getByRole('button', { name: 'Ocean waves', exact: true });
    await expect(waves).toHaveAttribute('aria-pressed', 'true');
    await page.clock.runFor(31 * 60_000);
    await expect(waves).toHaveAttribute('aria-pressed', 'false');
  });
});

test.describe('daily reminder', () => {
  test.use({ fixedTime: false });

  // Stands in for the browser's notifications, and records what it's asked to show.
  async function mockNotifications(page, permission) {
    await page.addInitScript((answer) => {
      globalThis.shown = [];
      globalThis.Notification = class extends EventTarget {
        static permission = localStorage.getItem('test:permission') ?? 'default';
        static async requestPermission() {
          localStorage.setItem('test:permission', answer);
          this.permission = answer;
          return answer;
        }
        constructor(title) {
          super();
          globalThis.shown.push(title);
        }
      };
      ServiceWorkerRegistration.prototype.showNotification = async (title) => {
        globalThis.shown.push(title);
      };
    }, permission);
    await page.clock.install({ time: NOW });
    await page.goto('/you.html');
  }

  const shown = (page) => page.evaluate(() => globalThis.shown.length);

  test('is off at first, reminds once at the chosen time, and turns off in the same place', async ({ page }) => {
    await mockNotifications(page, 'granted');
    await expect(page.locator('#reminder-state')).toHaveText('Reminders are off.');
    await page.getByLabel('Remind me at').fill('09:30');
    await page.getByRole('button', { name: 'Turn on reminders' }).click();
    await expect(page.locator('#reminder-state')).toHaveText('Reminders are on, for 09:30.');

    await page.clock.runFor(28 * 60_000);
    expect(await shown(page)).toBe(0);
    await page.clock.runFor(4 * 60_000);
    await expect.poll(() => shown(page)).toBe(1);
    await page.clock.runFor(60 * 60_000);
    expect(await shown(page)).toBe(1);

    await page.getByRole('button', { name: 'Turn off reminders' }).click();
    await expect(page.locator('#reminder-state')).toHaveText('Reminders are off.');
    await page.clock.runFor(24 * 60 * 60_000);
    expect(await shown(page)).toBe(1);
  });

  test("doesn't remind on a day you've checked in", async ({ page }) => {
    await mockNotifications(page, 'granted');
    await page.getByLabel('Remind me at').fill('09:30');
    await page.getByRole('button', { name: 'Turn on reminders' }).click();
    await expect(page.locator('#reminder-state')).toContainText('Reminders are on');
    await checkIn(page, 'Good');
    await expect(page.locator('#checkin-status')).toContainText('Check-in saved');
    await page.clock.runFor(2 * 60 * 60_000);
    expect(await shown(page)).toBe(0);
  });

  test('stays off when the browser says no', async ({ page }) => {
    await mockNotifications(page, 'denied');
    await page.getByRole('button', { name: 'Turn on reminders' }).click();
    await expect(page.locator('#reminder-status')).toContainText('reminders are still off');
    await expect(page.locator('#reminder-state')).toHaveText('Reminders are off.');
  });

  test('can be a calendar file instead', async ({ page }) => {
    await page.clock.install({ time: NOW });
    await page.goto('/you.html');
    await page.getByLabel('Remind me at').fill('20:15');
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download a calendar file' }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toBe('heal-reminder.ics');
    expect(await readFile(await download.path(), 'utf8')).toContain('DTSTART:20260310T201500\r\n');
  });
});

test('support matches the country you choose, and remembers it', async ({ page }) => {
  await page.goto('/you.html');
  const support = page.locator('#support');
  await expect(page.locator('#support-local')).toBeEmpty();
  await support.getByLabel('Show support for').selectOption('New Zealand');
  await expect(support.getByRole('link', { name: '111' })).toHaveAttribute('href', 'tel:111');
  await page.reload();
  await expect(support.getByRole('link', { name: '1737', exact: true })).toHaveAttribute('href', 'tel:1737');
  await expect(support).toContainText("not yet with each helpline's own website");
  await expect(support).toContainText("It isn't a medical or crisis service");
  await expect(support.getByRole('link', { name: 'Find a Helpline' })).toBeVisible();
});

test('a programme can be started, followed, shared and left', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (data) => localStorage.setItem('test:shared', JSON.stringify(data)) });
  });
  await seed(page, demoData());
  await page.goto('/index.html');
  const card = page.locator('.programme', { hasText: '7 days of kindness' });
  await card.getByRole('button', { name: 'Start' }).click();
  await expect(page.locator('#programme-status')).toHaveText('7 days of kindness starts today.');
  await expect(card).toContainText('1 of 7 days. Done for today.');

  await card.getByRole('button', { name: 'Share my progress' }).click();
  await expect(page.locator('#programme-status')).toContainText('Shared');
  const shared = await page.evaluate(() => JSON.parse(localStorage.getItem('test:shared')));
  expect(shared.text).toBe("I've done 1 of 7 days of kindness with Heal. Want to join me?");
  expect(shared.url).toMatch(/\/together\.html$/);

  await page.locator('.programme', { hasText: '14 days of gratitude' }).getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('button', { name: 'Share my progress' })).toHaveCount(1);

  await card.getByRole('button', { name: 'Leave' }).click();
  await expect(card.getByRole('button', { name: 'Start' })).toBeVisible();
  expect((await savedData(page)).kindness).toHaveLength(3);
});

test('text size, movement and contrast apply on every page', async ({ page }) => {
  await page.goto('/index.html');
  await page.getByLabel('Text size').selectOption('Larger');
  await page.getByLabel('Movement').selectOption('Less movement');
  await page.getByLabel('Contrast').selectOption('More contrast');
  await expect.poll(async () => (await savedData(page))?.settings.display).toEqual({ textSize: 'larger', motion: 'reduce', contrast: 'more' });

  await page.goto('/you.html');
  const html = page.locator('html');
  await expect(html).toHaveCSS('font-size', '21.6px');
  await expect(html).toHaveAttribute('data-motion-choice', 'reduce');
  await expect(html).toHaveAttribute('data-contrast', 'more');
});

for (const [label, selected, key, value] of [
  ['Text size', 'Larger', 'textSize', 'larger'],
  ['Movement', 'Less movement', 'motion', 'reduce'],
  ['Contrast', 'More contrast', 'contrast', 'more'],
]) {
  test(`queued ${label} choice survives a storage refresh`, async ({ page, context }) => {
    await seed(page, {});
    await page.goto('/index.html');
    const other = await context.newPage();
    await other.goto('/index.html');
    await page.evaluate(async (key) => {
      let acquired;
      const ready = new Promise((resolve) => { acquired = resolve; });
      window.releaseDisplayLock = null;
      navigator.locks.request(`heal:${key}`, async () => {
        await new Promise((resolve) => { window.releaseDisplayLock = resolve; acquired(); });
      });
      await ready;
    }, STORAGE_KEY);
    await page.getByLabel(label).selectOption(selected);
    await other.evaluate((key) => {
      const data = JSON.parse(localStorage.getItem(key));
      data.settings = { country: 'IE' };
      localStorage.setItem(key, JSON.stringify(data));
    }, STORAGE_KEY);
    await expect(page.getByLabel(label)).not.toHaveValue(value);
    await page.evaluate(() => window.releaseDisplayLock());
    await expect.poll(async () => (await savedData(page))?.settings.display[key]).toBe(value);
    await other.close();
  });
}

test.describe('fits a small screen with the largest text', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const name of ['index', 'you', 'together', 'world', 'impact']) {
    test(name, async ({ page }) => {
      const settings = { display: { textSize: 'larger', motion: 'system', contrast: 'system' }, programmes: [{ id: 'kindness-7', startedOn: daysAgo(3) }], country: 'CA' };
      await seed(page, { ...demoData(), settings });
      await page.goto(`/${name}.html`);
      await expect(page.locator('html')).toHaveCSS('font-size', '21.6px');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });
  }
});
