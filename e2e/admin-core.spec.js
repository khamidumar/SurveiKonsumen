import { expect, test } from '@playwright/test';

import { adminCredentials, loginAdminCookies, resetAdminAccount } from './helpers/admin-session.js';
import { withTestDb } from './helpers/db.js';

const NEW_PASSWORD = 'PasswordBaru-E2E-123';

async function readSetting(column) {
  return withTestDb(async (db) => {
    const { rows } = await db.query(`SELECT ${column} AS v FROM settings WHERE id = 1`);
    return rows[0].v;
  });
}

test.describe('Admin: login, pengaturan, ganti password', () => {
  test.afterAll(async () => {
    await resetAdminAccount();
  });

  // Login admin dibatasi 5×/menit per IP: spec ini memakai tepat 5 percobaan login.
  test('login via form @ 360: password salah lalu benar', async ({ page }) => {
    await resetAdminAccount();
    const { email, password } = adminCredentials();
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/admin/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill('salah-password-123');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page.getByRole('alert')).toContainText(
      'Email atau password yang Anda masukkan salah.',
    );

    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    // Ekspor pindah ke menu Data & Ekspor.
    await expect(page.getByRole('link', { name: /Ekspor Excel/ })).toHaveCount(0);
  });

  test('ubah pengaturan tersimpan di server', async ({ browser, page }) => {
    await page.context().addCookies(await loginAdminCookies(browser));
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/admin/pengaturan');
    await expect(page.getByRole('heading', { name: 'Pengaturan' })).toBeVisible();

    await page.getByLabel('Maks qty per produk').fill('7');
    await page.getByRole('switch', { name: 'Acak urutan katalog' }).click();
    const randomizeBefore = await readSetting('randomize_catalog_order');
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(
      page.getByText('Pengaturan berhasil disimpan dan tercatat di audit log.'),
    ).toBeVisible();

    expect(await readSetting('max_qty_per_product')).toBe(7);
    expect(await readSetting('randomize_catalog_order')).toBe(!randomizeBefore);

    await page.reload();
    await expect(page.getByLabel('Maks qty per produk')).toHaveValue('7');

    // Kolom angka yang dikosongkan tidak boleh tersimpan sebagai 0.
    const saldoBefore = await readSetting('saldo_awal');
    await page.getByLabel('Saldo awal (Rp)').fill('');
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(page.getByRole('alert')).toContainText('Saldo awal (Rp) belum diisi.');
    expect(await readSetting('saldo_awal')).toBe(saldoBefore);
  });

  test('@ 1280: akun password awal masuk ke Dashboard, ganti password lewat menu profil, lalu login ulang', async ({
    page,
  }) => {
    await resetAdminAccount({ mustChangePassword: true });
    const { email, password } = adminCredentials();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/admin/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

    await page.getByRole('button', { name: 'Profil admin' }).click();
    await expect(page.getByTestId('profile-email')).toHaveText(email);
    await expect(page.getByText('Peran: Admin')).toBeVisible();
    await page.getByRole('link', { name: 'Ganti password' }).click();
    await expect(page).toHaveURL(/\/admin\/akun$/);
    await expect(page.getByRole('heading', { name: 'Ganti Password' })).toBeVisible();

    await page.getByLabel('Password lama').fill(password);
    await page.getByLabel('Password baru').fill(NEW_PASSWORD);
    await page.getByRole('button', { name: 'Simpan Password Baru' }).click();
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByRole('button', { name: 'Keluar' }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(NEW_PASSWORD);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    expect(
      await withTestDb(async (db) => {
        const { rows } = await db.query(
          'SELECT must_change_password FROM admin_users WHERE email = $1',
          [email],
        );
        return rows[0].must_change_password;
      }),
    ).toBe(false);
  });
});
