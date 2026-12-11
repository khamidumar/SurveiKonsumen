import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';

const STATUS_SELECT = 'select';

test.describe('Admin: tampilan dropdown', () => {
  let adminCookies = [];

  test.beforeAll(async ({ browser }) => {
    adminCookies = await loginAdminCookies(browser);
  });

  test('desktop: panah sendiri, daftar mengikuti tema bila browser mendukung @ 1280', async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addCookies(adminCookies);
    const page = await context.newPage();
    await page.goto('/admin/responden');
    const select = page.locator(STATUS_SELECT).first();
    await expect(select).toBeVisible();

    const supported = await page.evaluate(() => CSS.supports('appearance: base-select'));
    test.skip(!supported, 'Browser ini belum mendukung appearance: base-select');

    const style = await select.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { appearance: cs.appearance, image: cs.backgroundImage };
    });
    // Panah berasal dari ::picker-icon, jadi tidak boleh ada panah latar (hindari panah ganda).
    expect(style.appearance).toBe('base-select');
    expect(style.image).toBe('none');

    // Memilih opsi tetap bekerja lewat <select> asli (v-model, a11y, tes lain tidak berubah).
    await select.selectOption({ label: 'Selesai' });
    await expect(select).toHaveValue(/.+/);
    await context.close();
  });

  test('HP/sentuh: panah latar sendiri, picker bawaan, tanpa meluber @ 360', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 360, height: 740 },
      isMobile: true,
      hasTouch: true,
    });
    await context.addCookies(adminCookies);
    const page = await context.newPage();
    await page.goto('/admin/responden');
    const select = page.locator(STATUS_SELECT).first();
    await expect(select).toBeVisible();

    const style = await select.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { appearance: cs.appearance, image: cs.backgroundImage };
    });
    expect(style.appearance).toBe('none');
    expect(style.image).toContain('svg');

    const box = await select.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await context.close();
  });
  test('produk: filter berupa <select>, tanpa datalist, daftar gelap mengikuti token @ 1280', async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addCookies(adminCookies);
    const page = await context.newPage();
    await page.goto('/admin/produk');
    await expect(
      page.locator('label', { has: page.getByText('Kriteria', { exact: true }) }).locator('select'),
    ).toBeVisible();

    // datalist digambar browser dan tidak bisa ditema, jadi tidak boleh dipakai di admin.
    await expect(page.locator('datalist')).toHaveCount(0);
    for (const label of ['Kategori', 'Grup', 'Kriteria']) {
      // Nama aksesibel <select> dalam label ikut memuat nilai terpilihnya, jadi cari lewat teks label.
      const field = page.locator('label', { has: page.getByText(label, { exact: true }) });
      await expect(field.locator('select')).toHaveCount(1);
    }

    const supported = await page.evaluate(() => CSS.supports('appearance: base-select'));
    test.skip(!supported, 'Browser ini belum mendukung appearance: base-select');
    await page.evaluate(() =>
      document.querySelector('#admin-root').setAttribute('data-theme', 'dark'),
    );
    const bg = await page
      .locator('label', { has: page.getByText('Kriteria', { exact: true }) })
      .locator('select')
      .evaluate((el) => getComputedStyle(el, '::picker(select)').backgroundColor);
    // Dasar gelap admin #252B3A (token HSL, selisih pembulatan <= 2), bukan hitam bawaan sistem.
    const channels = bg.match(/\d+/g).slice(0, 3).map(Number);
    [37, 43, 58].forEach((target, i) =>
      expect(Math.abs(channels[i] - target)).toBeLessThanOrEqual(2),
    );
    await context.close();
  });
});
