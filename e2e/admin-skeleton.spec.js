import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { VIEWPORTS } from './helpers/axe.js';

const PAGES = [
  { path: '/admin', api: '**/api/admin/stats*', label: 'Memuat statistik...' },
  { path: '/admin/produk', api: '**/api/admin/products*', label: 'Memuat produk...' },
  { path: '/admin/responden', api: '**/api/admin/respondents*', label: 'Memuat responden...' },
];

test.describe('Admin: kerangka pemuatan dan angka tumbuh', () => {
  let adminCookies = [];

  test.beforeAll(async ({ browser }) => {
    adminCookies = await loginAdminCookies(browser);
  });

  for (const vp of VIEWPORTS) {
    for (const item of PAGES) {
      test(`${item.path} menampilkan kerangka lalu isi @ ${vp.name}`, async ({ browser }) => {
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
        });
        await context.addCookies(adminCookies);
        const page = await context.newPage();

        // Tahan respons sebentar agar keadaan memuat terlihat.
        await page.route(item.api, async (route) => {
          await new Promise((r) => setTimeout(r, 700));
          await route.continue();
        });
        await page.goto(item.path);

        const status = page.getByRole('status').filter({ hasText: item.label });
        await expect(status).toBeAttached();
        await expect(status.locator('.animate-pulse').first()).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow).toBe(false);

        await expect(status).toHaveCount(0, { timeout: 10_000 });
        await context.close();
      });
    }
  }

  test('reduced motion: angka dashboard langsung bernilai akhir', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    await context.addCookies(adminCookies);
    const page = await context.newPage();
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Responden selesai' })).toBeVisible();
    await expect(page.locator('[aria-hidden="true"].tabular-nums, .tabular-nums > [aria-hidden]'))
      .toHaveCount(0);
    await context.close();
  });
});
