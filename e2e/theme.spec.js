import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { expectNoContrastViolations, VIEWPORTS } from './helpers/axe.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import { muteRealtime } from './helpers/realtime.js';
import { assertNoHorizontalScroll } from './helpers/respondent.js';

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

// Latar tema (neumorphism): terang #E0E5EC, gelap #252B3A (toleransi pembulatan HSL ±2).
const LIGHT_BG = /^rgb\((22[2-6]), (22[7-9]|23[01]), (23[4-8])\)$/;
const DARK_BG = /^rgb\((3[5-9]), (4[1-5]), (5[6-9]|60)\)$/;

async function themeBackground(page) {
  return page.evaluate(() => {
    const el = document.querySelector('#admin-root');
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
      await expect(page.getByRole('heading', { name: 'Masuk ke panel admin' })).toBeVisible();
      await expect(page.locator('#admin-root')).toHaveAttribute('data-theme', 'light');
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
            await muteRealtime(page);
            await page.goto(route);
            await page.waitForLoadState('networkidle');
            await expect(page.locator('h1').first()).toBeVisible();
            await expect(page.locator('#admin-root')).toHaveAttribute('data-theme', theme);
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
        const root = page.locator('#admin-root');
        await expect(root).toHaveAttribute('data-theme', 'light');
        expect(await themeBackground(page)).toMatch(LIGHT_BG);

        const toDark = header.getByRole('button', { name: 'Ganti ke tema gelap' });
        await expect(toDark).toHaveAttribute('aria-pressed', 'false');
        const box = await toDark.boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
        await toDark.click();
        await expect(root).toHaveAttribute('data-theme', 'dark');
        expect(await themeBackground(page)).toMatch(DARK_BG);
        await expect(header.getByRole('button', { name: 'Ganti ke tema terang' })).toHaveAttribute(
          'aria-pressed',
          'true',
        );
        // Warna ikon matahari tidak boleh bocor ke teks halaman (pernah mewarnai semua teks kuning).
        const h1Color = await page
          .locator('h1')
          .first()
          .evaluate((e) => getComputedStyle(e).color);
        expect(h1Color).not.toBe('rgb(252, 211, 77)');
        await assertNoHorizontalScroll(page, vp.width);

        await page.reload();
        await expect(root).toHaveAttribute('data-theme', 'dark');
        await header.getByRole('button', { name: 'Ganti ke tema terang' }).click();
        await expect(root).toHaveAttribute('data-theme', 'light');
      });
    }
  });
});
