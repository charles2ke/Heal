import { readFile } from 'node:fs/promises';

import { TODAY, daysAgo, demoData, expect, savedData, seed, test } from './fixtures.js';

const PASSPHRASE = 'four quiet garden snails';

test('shows 90 days by week and 12 months by month, without averaging a few check-ins', async ({ page }) => {
  const steady = Array.from({ length: 10 }, (_, index) => ({ date: daysAgo(55 + index), mood: 4, note: '' }));
  await seed(page, { checkins: [...steady, { date: daysAgo(1), mood: 1, note: '' }] });
  await page.goto('/impact.html');
  await expect(page.locator('#mood-summary')).toHaveText("You checked in on 1 of the last 30 days, and that's too few for an average.");

  await page.getByLabel('Show', { exact: true }).selectOption('90');
  await expect(page.locator('#mood-bars > li')).toHaveCount(13);
  await expect(page.locator('#mood-summary')).toHaveText('You checked in on 11 days in the last 90 days. Your mood averaged 3.7 out of 5.');
  await expect(page.locator('#mood-bars')).toContainText('4 Mar to 10 Mar: 1 check-in, too few for an average');
  await expect(page.locator('#mood-few')).toBeVisible();

  await page.getByLabel('Show', { exact: true }).selectOption('365');
  await expect(page.locator('#mood-bars > li')).toHaveCount(12);
  await expect(page.locator('#mood-bars')).toContainText('January 2026: 4 out of 5, from 10 check-ins');
});

test('sets this month beside the last', async ({ page }) => {
  await seed(page, demoData());
  await page.goto('/impact.html');
  await expect(page.locator('#month-current')).toHaveText('March 2026 so far');
  await expect(page.locator('#month-previous')).toHaveText('February 2026');
  const rows = page.locator('#months-body tr');
  await expect(rows.nth(0).locator('td')).toHaveText(['6 of 10', '0 of 28']);
  await expect(rows.nth(1).locator('td')).toHaveText(['3.7 / 5', '–Not enough to average']);
});

test('shows how your sleep and mood go together', async ({ page }) => {
  const moods = [5, 4, 5, 2, 1, 3];
  const nights = [[5, 8], [4, 8], [4, 9], [2, 5], [1, 6], [3, 6]];
  await seed(page, {
    checkins: moods.map((mood, index) => ({ date: daysAgo(index), mood, note: '' })),
    sleep: nights.map(([quality, hours], index) => ({ date: daysAgo(index), quality, hours })),
  });
  await page.goto('/impact.html');
  await expect(page.locator('#sleep-summary')).toHaveText('You noted your sleep on 6 of the last 30 days, and your sleep quality averaged 3.2 out of 5 and you slept about 7 hours a night.');
  await expect(page.locator('#sleep-compare > li')).toHaveText([
    "After 3 nights you slept well, your mood averaged 4.7 out of 5. After 3 nights you didn't, it averaged 2.",
    'After 3 nights of 7 hours or more, your mood averaged 4.7 out of 5. After 3 nights shorter than that, it averaged 2.',
  ]);
  await expect(page.locator('#sleep-hint')).toContainText('not what causes what');
  await expect(page.locator('#day-list')).toContainText('Very good, 8 hours');
});

test('says when there are too few nights to say anything', async ({ page }) => {
  await seed(page, { sleep: [{ date: TODAY, quality: 1, hours: 3 }] });
  await page.goto('/impact.html');
  await expect(page.locator('#sleep-summary')).toHaveText("You noted your sleep on 1 of the last 30 days. That's too few for an average.");
  await expect(page.locator('#sleep-compare')).toBeHidden();
});

test('searches the journal and opens the day', async ({ page }) => {
  await seed(page, demoData());
  await page.goto('/impact.html');
  const list = page.locator('#journal-list > li');
  await expect(list).toHaveCount(10);
  await expect(page.locator('#journal-status')).toHaveText('13 entries.');
  await page.getByRole('button', { name: 'Show more' }).click();
  await expect(list).toHaveCount(13);
  await expect(list.nth(10).getByRole('button')).toBeFocused();

  await page.getByLabel('Search for').fill('NEIGHBOUR');
  await expect(page.locator('#journal-status')).toHaveText('2 entries found, on 2 days.');
  await page.getByLabel('In', { exact: true }).selectOption('Acts of kindness');
  await expect(list).toHaveCount(1);
  expect(page.url()).not.toContain('NEIGHBOUR');

  await list.getByRole('button').click();
  await expect(page.locator('#day-heading')).toBeFocused();
  await expect(page.locator('#day-list')).toContainText('Helped a neighbour carry their shopping');

  await page.getByLabel('Search for').fill('zebra');
  await expect(page.locator('#journal-status')).toHaveText('Nothing found. Try another word.');
});

test('an encrypted backup only opens with its passphrase', async ({ page }) => {
  const settings = { country: 'IE' };
  await seed(page, { ...demoData(), sleep: [{ date: TODAY, quality: 4, hours: 8 }], settings });
  await page.goto('/impact.html');
  await expect(page.locator('#your-data')).toContainText("aren't encrypted");

  await page.getByRole('button', { name: 'Export an encrypted backup' }).click();
  const encrypt = page.getByRole('dialog', { name: 'Export an encrypted backup' });
  await encrypt.getByLabel('Passphrase', { exact: true }).fill(PASSPHRASE);
  await encrypt.getByLabel('Passphrase again').fill('something else');
  await encrypt.getByRole('button', { name: 'Encrypt and download' }).click();
  await expect(encrypt.getByRole('alert')).toHaveText("The two passphrases don't match.");
  await encrypt.getByLabel('Passphrase again').fill(PASSPHRASE);
  const downloading = page.waitForEvent('download');
  await encrypt.getByRole('button', { name: 'Encrypt and download' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe(`heal-backup-${TODAY}.encrypted.json`);
  await expect(page.locator('#data-status')).toContainText('Exported 16 entries in an encrypted backup.');
  await expect(page.locator('#encrypt-passphrase')).toHaveValue('');
  const file = await readFile(await download.path());
  expect(file.toString()).not.toContain('grandad');

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete all my data' }).click();
  await expect.poll(() => savedData(page)).toBeNull();

  const input = page.locator('#import-file');
  const decrypt = page.getByRole('dialog', { name: 'Open an encrypted backup' });
  const upload = { name: 'backup.json', mimeType: 'application/json', buffer: file };
  await input.setInputFiles(upload);
  await decrypt.getByLabel('Passphrase').fill('not the passphrase');
  await decrypt.getByRole('button', { name: 'Open backup' }).click();
  await expect(decrypt.getByRole('alert')).toContainText("That passphrase doesn't open this backup");
  await decrypt.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('#data-status')).toHaveText('Import cancelled. Nothing was changed.');
  expect(await savedData(page)).toBeNull();

  await input.setInputFiles(upload);
  await decrypt.getByLabel('Passphrase').fill(PASSPHRASE);
  await decrypt.getByRole('button', { name: 'Open backup' }).click();
  await expect(page.locator('#data-status')).toHaveText('Imported 16 entries.');
  const saved = await savedData(page);
  expect(saved.sleep).toHaveLength(1);
  expect(saved.settings.country).toBe('IE');
});

test('refuses an encrypted export whose UTF-8 data exceeds the import limit', async ({ page }) => {
  await page.goto('/index.html');
  const bytes = await page.evaluate(async (today) => {
    const { Store } = await import('/assets/js/store.js');
    const { exportPayload } = await import('/assets/js/impact.js');
    const store = new Store();
    const dateFor = (index) => new Date(Date.parse(`${today}T12:00:00Z`) - index * 86400000).toISOString().slice(0, 10);
    await store.update((data) => {
      data.checkins = Array.from({ length: 5000 }, (_, index) => ({ date: dateFor(index), mood: 4, note: '安'.repeat(280) }));
      data.kindness = Array.from({ length: 1800 }, (_, index) => ({ id: `k${index}`, date: dateFor(index), ideaId: null, text: '安'.repeat(200) }));
      return data;
    });
    return new Blob([JSON.stringify(exportPayload(store.read(), new Date(`${today}T12:00:00Z`)), null, 2)]).size;
  }, TODAY);
  expect(bytes).toBeGreaterThan(5 * 1024 * 1024);
  await page.goto('/impact.html');
  const downloads = [];
  page.on('download', (download) => downloads.push(download));
  await page.getByRole('button', { name: 'Export an encrypted backup' }).click();
  await expect(page.locator('#data-status')).toHaveText('Your data is too large for an encrypted backup that Heal can import. Nothing was exported.');
  await expect(page.locator('#encrypt-dialog')).toBeHidden();
  expect(downloads).toHaveLength(0);
});

for (const choice of ['cancel', 'merge', 'replace']) {
  test(`asks before an empty-device import enables reminders: ${choice}`, async ({ page }) => {
    await page.goto('/impact.html');
    const backup = {
      app: 'heal',
      version: 2,
      data: { settings: { reminder: { enabled: true, time: '21:00' } } },
    };
    await page.locator('#import-file').setInputFiles({
      name: 'reminders.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(backup)),
    });
    const dialog = page.locator('#import-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Replacing will turn on daily reminders on this device.');
    expect(await savedData(page)).toBeNull();
    await page.locator(`#import-${choice}`).click();
    if (choice === 'cancel') {
      await expect(page.locator('#data-status')).toHaveText('Import cancelled. Nothing was changed.');
      expect(await savedData(page)).toBeNull();
    } else {
      await expect(dialog).toBeHidden();
      await expect.poll(async () => (await savedData(page))?.settings.reminder.enabled).toBe(choice === 'replace');
    }
  });
}

for (const hasCheckins of [false, true]) {
  for (const range of ['30', '90', '365']) {
    test(`calendar navigation leaves the ${range}-day mood summary unchanged (${hasCheckins ? 'saved' : 'empty'})`, async ({ page }) => {
      if (hasCheckins) await seed(page, demoData());
      await page.goto('/impact.html');
      await page.locator('#mood-range').selectOption(range);
      await page.evaluate(() => {
        const summary = document.getElementById('mood-summary');
        window.summaryMutations = 0;
        window.summaryLink = summary.querySelector('a');
        new MutationObserver((records) => { window.summaryMutations += records.length; })
          .observe(summary, { childList: true, characterData: true, subtree: true });
      });
      const summary = await page.locator('#mood-summary').textContent();
      await page.locator('#calendar-body button[tabindex="0"]').press('ArrowLeft');
      await expect(page.locator('#day-heading')).toHaveText('Monday 9 March');
      await expect(page.locator('#mood-summary')).toHaveText(summary);
      expect(await page.evaluate(() => window.summaryMutations)).toBe(0);
      if (!hasCheckins && range === '30') {
        expect(await page.evaluate(() => window.summaryLink === document.querySelector('#mood-summary a'))).toBe(true);
      }
      await page.locator('#mood-range').selectOption(range === '30' ? '90' : '30');
      await expect(page.locator('#mood-summary')).not.toHaveText(summary);
      expect(await page.evaluate(() => window.summaryMutations)).toBeGreaterThan(0);
    });
  }
}
