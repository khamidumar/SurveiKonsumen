import { expect, test } from '@playwright/test';

import { VIEWPORTS } from './helpers/axe.js';
import { assertNoHorizontalScroll, setSurveyOpen } from './helpers/respondent.js';

const intro = (page) => page.getByTestId('intro-box');
const startLink = (page) => page.getByRole('link', { name: 'Mulai isi survei' });

test.describe('Animasi pembuka beranda', () => {
  test.beforeAll(() => setSurveyOpen(true));

  for (const vp of VIEWPORTS) {
    test(`tampil saat pertama membuka lalu hilang sendiri @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await expect(intro(page)).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await expect(intro(page)).toHaveCount(0, { timeout: 5_000 });
      await expect(startLink(page)).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
    });
  }

  test('tidak diputar ulang setelah refresh di tab yang sama', async ({ page }) => {
    await page.goto('/');
    await expect(intro(page)).toBeVisible();
    await page.reload();
    await expect(startLink(page)).toBeVisible();
    await expect(intro(page)).toHaveCount(0);
  });

  test('ketukan melewati animasi tanpa menekan tombol di baliknya', async ({ page }) => {
    await page.goto('/');
    await expect(intro(page)).toBeVisible();
    const target = await startLink(page).boundingBox();
    await page.mouse.click(target.x + target.width / 2, target.y + target.height / 2);
    await expect(intro(page)).toHaveCount(0, { timeout: 500 });
    await expect(page).toHaveURL(/\/$/);
  });

  test('Escape melewati animasi', async ({ page }) => {
    await page.goto('/');
    await expect(intro(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(intro(page)).toHaveCount(0, { timeout: 500 });
  });

  test('tidak tampil saat prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(startLink(page)).toBeVisible();
    await expect(intro(page)).toHaveCount(0);
  });
});
