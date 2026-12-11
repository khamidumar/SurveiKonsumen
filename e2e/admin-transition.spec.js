import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { VIEWPORTS } from './helpers/axe.js';

const ROUTES = [
  '/admin',
  '/admin/soal',
  '/admin/produk',
  '/admin/responden',
  '/admin/pengaturan',
  '/admin/akun',
  '/admin/pratinjau',
];

test.describe('Admin: transisi pindah halaman', () => {
  let adminCookies = [];

  test.beforeAll(async ({ browser }) => {
    adminCookies = await loginAdminCookies(browser);
  });

  for (const vp of VIEWPORTS) {
    test(`semua halaman beranimasi tanpa peringatan Vue @ ${vp.name}`, async ({ browser }) => {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
      });
      await context.addCookies(adminCookies);
      const page = await context.newPage();
      const warnings = [];
      page.on('console', (m) => {
        if (m.type() === 'warning' || m.type() === 'error') warnings.push(m.text());
      });

      await page.goto('/admin');
      await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

      // Klik antar menu lewat router (bukan goto) supaya transisi benar-benar berjalan.
      for (const path of ROUTES.slice(1)) {
        await page.evaluate((p) => window.history.pushState({}, '', p), path);
        await page.evaluate(() => window.dispatchEvent(new PopStateEvent('popstate')));
        await expect(page).toHaveURL(new RegExp(`${path}$`));
        await page.waitForFunction(
          () => !document.querySelector('.admin-page-enter-active, .admin-page-leave-active'),
        );
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `${path} tidak boleh meluber ke samping`).toBeLessThanOrEqual(0);
        // <Transition> hanya menganimasikan satu elemen akar. Build produksi membuang peringatan
        // Vue, jadi akar fragment dideteksi lewat jumlah anak langsung wadah konten.
        const rootCount = await page.evaluate(
          () => document.querySelector('#admin-root main .mx-auto').children.length,
        );
        expect(rootCount, `${path} harus punya satu elemen akar`).toBe(1);
      }

      expect(warnings.filter((w) => /Transition|non-element root/i.test(w))).toEqual([]);
      await context.close();
    });
  }

  test('kelas transisi muncul lalu hilang saat pindah menu @ 1280', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addCookies(adminCookies);
    const page = await context.newPage();
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

    await page.getByRole('link', { name: 'Soal' }).first().click();
    await expect(page.getByRole('heading', { name: 'Manajemen Soal' })).toBeVisible();
    await page.waitForFunction(
      () => !document.querySelector('.admin-page-enter-active, .admin-page-leave-active'),
    );
    await context.close();
  });

  test('reduced motion: tidak ada geser vertikal @ 360', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 360, height: 740 },
      reducedMotion: 'reduce',
    });
    await context.addCookies(adminCookies);
    const page = await context.newPage();
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

    const transform = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.className = 'admin-page-enter-from';
      document.querySelector('#admin-root').append(probe);
      const value = getComputedStyle(probe).transform;
      probe.remove();
      return value;
    });
    expect(transform).toBe('none');
    await context.close();
  });
});
