import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { expectNoContrastViolations, VIEWPORTS } from './helpers/axe.js';

// Tema RetroWave hanya untuk admin; halaman responden tetap terang.
const ADMIN_ROUTES = [
  '/admin',
  '/admin/soal',
  '/admin/soal/impor',
  '/admin/produk',
  '/admin/produk/impor',
  '/admin/produk/foto-massal',
  '/admin/responden',
  '/admin/pengaturan',
  '/admin/akun',
  '/admin/pratinjau',
];
const RESPONDENT_PUBLIC_ROUTES = ['/', '/mulai', '/lanjutkan', '/ditutup'];

async function themeBackground(page) {
  return page.evaluate(() => {
    const el = document.querySelector('.theme-retrowave');
    return el ? getComputedStyle(el).backgroundColor : null;
  });
}

test.describe('Tema admin RetroWave vs responden netral', () => {
  for (const route of RESPONDENT_PUBLIC_ROUTES) {
    test(`${route} tetap tema terang (tanpa RetroWave)`, async ({ page }) => {
      await page.goto(route);
      await expect(page.locator('.theme-retrowave')).toHaveCount(0);
      const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(bodyBg).toBe('rgb(255, 255, 255)');
      await expect(page.locator('h1').first()).toBeVisible();
      await expectNoContrastViolations(page);
    });
  }

  for (const vp of VIEWPORTS) {
    test(`/admin/login memakai RetroWave & kontras AA @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/admin/login');
      await expect(page.getByRole('heading', { name: 'Login Admin' })).toBeVisible();
      await expect(page.locator('.theme-retrowave')).toHaveCount(1);
      // #0A0A2E = rgb(10, 10, 46); toleransi pembulatan HSL.
      expect(await themeBackground(page)).toMatch(/^rgb\((9|10|11), (9|10|11), (45|46|47)\)$/);
      await expectNoContrastViolations(page);
    });
  }

  test.describe('admin (authenticated)', () => {
    let adminCookies = [];

    test.beforeAll(async ({ browser }) => {
      adminCookies = await loginAdminCookies(browser);
    });

    test.beforeEach(async ({ context }) => {
      await context.addCookies(adminCookies);
    });

    for (const route of ADMIN_ROUTES) {
      for (const vp of VIEWPORTS) {
        test(`${route} RetroWave & kontras AA @ ${vp.name}`, async ({ page }) => {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto(route);
          await page.waitForLoadState('networkidle');
          await expect(page.locator('h1').first()).toBeVisible();
          await expect(page.locator('.theme-retrowave')).toHaveCount(1);
          await expectNoContrastViolations(page);
        });
      }
    }
  });
});
