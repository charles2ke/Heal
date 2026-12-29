import { daysAgo, demoData, expect, seed, test } from './fixtures.js';

// Full-page screenshots of every page in both themes, saved to
// screenshots/<project>/ and uploaded by CI so reviewers can see each change.
// The demo data, with enough nights to compare, a programme and a country.
const DATA = {
  ...demoData(),
  sleep: [[3, 6], [4, 8], [2, 5], [4, 7.5], [5, 8], [3, 6.5]].map(([quality, hours], index) => ({ date: daysAgo([6, 5, 4, 2, 1, 0][index]), quality, hours })),
  settings: { country: 'GB', programmes: [{ id: 'kindness-7', startedOn: daysAgo(3) }] },
};

const PAGES = ['index', 'you', 'together', 'world', 'impact'];

for (const theme of ['light', 'dark']) {
  for (const name of PAGES) {
    test(`screenshot ${name} (${theme})`, async ({ page }, testInfo) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await seed(page, DATA);
      await page.goto(`/${name}.html`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      if (name === 'world') await expect(page.locator('#goal-list > li')).toHaveCount(17);
      if (name === 'index') await expect(page.locator('#offline-status')).toBeVisible();
      await page.screenshot({ path: `screenshots/${testInfo.project.name}/${name}-${theme}.png`, fullPage: true });
    });
  }
}
