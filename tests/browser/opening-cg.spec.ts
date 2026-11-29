import { test, expect } from '@playwright/test';

test('opening CG appears before the 221B dialogue and can be skipped', async ({ page }) => {
  await page.goto('/?cg=hold');
  await page.getByRole('button', { name: '开始调查' }).click();
  await expect(page.locator('.cg-stage')).toBeVisible();
  await expect(page.locator('.cg-video')).toBeVisible();
  await expect(page.locator('.cg-load')).toBeVisible();
  await expect(page.locator('.cg-load span')).toContainText('%');
  await page.getByRole('button', { name: '跳过开场 CG' }).click();
  await expect(page.locator('.cg-stage')).toHaveCount(0, { timeout: 4000 });
  await expect(page.locator('.dialogue-box')).toContainText('福尔摩斯先生');
});

test('cg=off starts the opening dialogue directly', async ({ page }) => {
  await page.goto('/?cg=off');
  await page.getByRole('button', { name: '开始调查' }).click();
  await expect(page.locator('.dialogue-box')).toContainText('福尔摩斯先生');
  await expect(page.locator('.cg-stage')).toHaveCount(0);
});

test('mobile viewport keeps the CG stage and loading bar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?cg=hold');
  await page.getByRole('button', { name: '开始调查' }).click();
  await expect(page.locator('.cg-stage')).toBeVisible();
  await expect(page.locator('.cg-video')).toBeVisible();
  await expect(page.locator('.cg-load')).toBeVisible();
  await page.getByRole('button', { name: '跳过开场 CG' }).click();
  await expect(page.locator('.cg-stage')).toHaveCount(0, { timeout: 4000 });
  await expect(page.locator('.dialogue-box')).toContainText('福尔摩斯先生');
});
