import { expect, test } from '@playwright/test';

import { adminCredentials, loginAdminCookies } from './helpers/admin-session.js';
import { VIEWPORTS } from './helpers/axe.js';
import { assertNoHorizontalScroll } from './helpers/respondent.js';

test.describe('Ketahanan navigasi: 404, sesi berakhir, koneksi putus', () => {
  for (const vp of VIEWPORTS) {
    test(`URL tak dikenal menampilkan 404 @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/halaman-yang-tidak-ada');
      await expect(page.getByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await page.getByRole('link', { name: 'Ke beranda survei' }).click();
      await expect(page).toHaveURL(/\/$/);
    });

    test(`halaman /sesi-berakhir tampil dan tidak meluap @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/sesi-berakhir');
      await expect(page.getByRole('heading', { name: 'Sesi Anda berakhir' })).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
    });
  }

  test('server mati saat membuka tahap survei: layar koneksi + coba lagi pulih', async ({
    page,
  }) => {
    let down = true;
    await page.route('**/api/me', (route) =>
      down ? route.abort('failed') : route.continue(),
    );
    await page.goto('/survei');
    await expect(page.getByRole('heading', { name: 'Koneksi bermasalah' })).toBeVisible();
    // Masih gagal: tetap di layar koneksi.
    await page.getByRole('button', { name: 'Coba lagi' }).click();
    await expect(page.getByRole('heading', { name: 'Koneksi bermasalah' })).toBeVisible();
    down = false;
    await page.getByRole('button', { name: 'Coba lagi' }).click();
    // Tanpa sesi responden, guard mengembalikan ke beranda: bukan layar kosong.
    await expect(page).toHaveURL(/\/$/);
  });

  test('tautan coba lagi menolak tujuan di luar situs', async ({ page }) => {
    await page.goto('/koneksi?dari=//evil.example/x');
    await page.getByRole('button', { name: 'Coba lagi' }).click();
    await expect(page).toHaveURL(/127\.0\.0\.1|localhost/);
    await expect(page).toHaveURL(/\/$/);
  });

  test('/admin/xyz tanpa sesi ke login; dengan sesi menampilkan 404 admin', async ({
    page,
    browser,
  }) => {
    await page.goto('/admin/xyz');
    await expect(page).toHaveURL(/\/admin\/login\?redirect=\/admin\/xyz/);

    const cookies = await loginAdminCookies(browser);
    await page.context().addCookies(cookies);
    await page.goto('/admin/xyz');
    await expect(page.getByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeVisible();
    await page.getByRole('link', { name: 'Ke dashboard' }).click();
    await expect(page).toHaveURL(/\/admin$/);
  });

  test('sesi admin habis di tengah kerja: ke login dengan pesan, lalu kembali ke halaman semula', async ({
    page,
    browser,
  }) => {
    const cookies = await loginAdminCookies(browser);
    await page.context().addCookies(cookies);
    await page.goto('/admin/responden');
    await expect(page.locator('#admin-sidebar')).toBeVisible();

    // Sesi hilang di server. Pindah halaman lewat menu memicu query baru -> 401 -> penangan global.
    await page.context().clearCookies();
    await page.locator('#admin-sidebar').getByRole('link', { name: 'Pengaturan' }).click();
    await expect(page).toHaveURL(/\/admin\/login\?redirect=\/admin\/pengaturan.*sesi=berakhir/);
    await expect(page.getByText('Sesi admin berakhir')).toBeVisible();

    // Masuk lagi: kembali ke halaman semula, bukan dashboard.
    const { email, password } = adminCredentials();
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/admin\/pengaturan$/);
  });
});
