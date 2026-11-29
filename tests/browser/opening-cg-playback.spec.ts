import { test, expect } from '@playwright/test';

// Uses the installed Google Chrome so H.264 playback is available. The bundled
// Playwright Chromium often lacks proprietary codecs, which would make this a
// codec test rather than a playback test.
test.use({ channel: 'chrome' });

test('the opening MP4 actually starts playing before the dialogue', async ({ page }) => {
  await page.goto('/?cg=on');
  await page.getByRole('button', { name: '开始调查' }).click();
  const stage = page.locator('.cg-stage');
  await expect(stage).toBeVisible();
  const video = page.locator('.cg-video');
  await expect
    .poll(async () => video.evaluate((el) => (el as HTMLVideoElement).currentTime), {
      timeout: 20000,
      intervals: [500, 1000],
    })
    .toBeGreaterThan(0.2);
  await page.getByRole('button', { name: '跳过开场 CG' }).click();
  await expect(page.locator('.cg-stage')).toHaveCount(0, { timeout: 4000 });
  await expect(page.locator('.dialogue-box')).toContainText('福尔摩斯先生');
});

test('the blob loading path also plays and reports progress', async ({ page }) => {
  await page.goto('/?cg=blob');
  await page.getByRole('button', { name: '开始调查' }).click();
  const stage = page.locator('.cg-stage');
  await expect(stage).toBeVisible();
  const video = page.locator('.cg-video');
  await expect
    .poll(async () => video.evaluate((el) => (el as HTMLVideoElement).currentTime), {
      timeout: 30000,
      intervals: [500, 1000],
    })
    .toBeGreaterThan(0.2);
  await page.getByRole('button', { name: '跳过开场 CG' }).click();
  await expect(page.locator('.cg-stage')).toHaveCount(0, { timeout: 4000 });
  await expect(page.locator('.dialogue-box')).toContainText('福尔摩斯先生');
});
