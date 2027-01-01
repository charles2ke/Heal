import { NOW, expect, test } from './fixtures.js';

test.describe('wind-down sound failures', () => {
  test.use({ fixedTime: false });

  for (const failure of ['constructor', 'createGain']) {
    test(`a wind-down ${failure} failure does not stop the session and is explained`, async ({ page }) => {
      await page.clock.install({ time: NOW });
      await page.addInitScript((failurePoint) => {
        globalThis.audioAttempts = 0;
        globalThis.audioClosed = 0;
        globalThis.AudioContext = class {
          constructor() {
            globalThis.audioAttempts++;
            if (failurePoint === 'constructor') throw new Error('Audio is unavailable');
          }
          createGain() { throw new Error('Audio is unavailable'); }
          close() {
            globalThis.audioClosed++;
            return Promise.resolve();
          }
        };
      }, failure);
      await page.goto('/you.html');
      await page.getByLabel('Then play').selectOption('Ocean waves');
      await page.getByRole('button', { name: 'Wind down' }).click();

      const dialog = page.getByRole('dialog', { name: 'Wind-down: relax your body' });
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText('Lie down and get comfortable.');
      await expect(page.locator('#sound-status')).toHaveText(
        "Sorry, this browser couldn't prepare the sound. Your wind-down session will continue without it.",
      );
      await expect(dialog).toHaveAttribute('aria-describedby', 'session-progress');
      await expect(dialog.locator('#session-progress')).toContainText(
        "Sorry, this browser couldn't prepare the sound. Your wind-down session will continue without it.",
      );
      await page.clock.runFor(305_000);
      await expect(dialog).toContainText("Sleep well. Sorry, this browser couldn't play that sound.");
      expect(await page.evaluate(() => [globalThis.audioAttempts, globalThis.audioClosed]))
        .toEqual([1, failure === 'createGain' ? 1 : 0]);
    });
  }
});
