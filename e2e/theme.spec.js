import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { expectNoContrastViolations, VIEWPORTS } from './helpers/axe.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';

// Tema admin (terang/gelap) hanya untuk admin; halaman responden tetap terang.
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
  '/admin/akun/akses',
  '/admin/pratinjau',
];
const RESPONDENT_PUBLIC_ROUTES = ['/', '/mulai', '/lanjutkan', '/ditutup'];

// Latar tema: terang #F6F5F1, gelap #161513 (toleransi pembulatan HSL ±2).
const LIGHT_BG = /^rgb\(24[4-8], 24[3-7], (239|24[0-3])\)$/;
const DARK_BG = /^rgb\((19|2[0-4]), (19|2[0-3]), (1[6-9]|2[01])\)$/;

async function themeBackground(page) {
  return page.evaluate(() => {
    const el = document.querySelector('.theme-admin');
    return el ? getComputedStyle(el).backgroundColor : null;
  });
}

const themeCookie = (value) => ({
  name: 'admin_theme',
  value,
  url: `${E2E_BASE_URL}/admin`,
});

test.describe('Tema admin terang/gelap vs responden netral', () => {
  for (const route of RESPONDENT_PUBLIC_ROUTES) {
    test(`${route} tetap tema terang responden`, async ({ page }) => {
      await page.goto(route);
      await expect(page.locator('.theme-admin')).toHaveCount(0);
      const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(bodyBg).toBe('rgb(255, 255, 255)');
      await expect(page.locator('h1').first()).toBeVisible();
      await expectNoContrastViolations(page);
    });
  }

  for (const vp of VIEWPORTS) {
    test(`/admin/login tema terang & kontras AA @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/admin/login');
      await expect(page.getByRole('heading', { name: 'Login Admin' })).toBeVisible();
      await expect(page.locator('.theme-admin')).toHaveAttribute('data-theme', 'light');
      expect(await themeBackground(page)).toMatch(LIGHT_BG);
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

    for (const theme of ['light', 'dark']) {
      for (const route of ADMIN_ROUTES) {
        for (const vp of VIEWPORTS) {
          test(`${route} tema ${theme} & kontras AA @ ${vp.name}`, async ({ page, context }) => {
            await context.addCookies([themeCookie(theme)]);
            await page.setViewportSize({ width: vp.width, height: vp.height });
            await page.goto(route);
            await page.waitForLoadState('networkidle');
            await expect(page.locator('h1').first()).toBeVisible();
            await expect(page.locator('.theme-admin')).toHaveAttribute('data-theme', theme);
            await expectNoContrastViolations(page);
          });
        }
      }
    }

    for (const vp of VIEWPORTS) {
      test(`tombol tema di header berganti dan tersimpan @ ${vp.name}`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/admin');
        const header = page.locator('header');
        const root = page.locator('.theme-admin');
        await expect(root).toHaveAttribute('data-theme', 'light');
        expect(await themeBackground(page)).toMatch(LIGHT_BG);

        await header.getByRole('button', { name: 'Ganti ke tema gelap' }).click();
        await expect(root).toHaveAttribute('data-theme', 'dark');
        expect(await themeBackground(page)).toMatch(DARK_BG);

        await page.reload();
        await expect(root).toHaveAttribute('data-theme', 'dark');
        await header.getByRole('button', { name: 'Ganti ke tema terang' }).click();
        await expect(root).toHaveAttribute('data-theme', 'light');
      });
    }
  });
});
