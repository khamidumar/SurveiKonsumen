import { createHash, randomBytes } from 'node:crypto';

import { expect, test } from '@playwright/test';
import bcrypt from 'bcryptjs';

import { loginAdminCookies } from './helpers/admin-session.js';
import { withTestDb } from './helpers/db.js';

/**
 * PRD v1.17 FR-A-06 (lupa password) & FR-A-07 (akses admin). Admin utama tidak disentuh
 * (cookie-nya dipakai spec lain); akun uji dibuat dan dihapus di sini. Setiap halaman
 * memakai X-Forwarded-For sendiri agar kuota login per IP tidak bertabrakan.
 */
const RESET_EMAIL = 'e2e-reset@survei.test';
const NEW_ADMIN_EMAIL = 'e2e-admin-baru@contoh.local';
const OLD_PASSWORD = 'password-lama-e2e-1';
const NEW_PASSWORD = 'password-baru-e2e-1';
const TEMP_PASSWORD = 'sementara-e2e-123';

/** Daftar akun di halaman Akses admin (toast vue-sonner juga berupa listitem). */
const adminList = (page) => page.getByRole('region', { name: /Daftar akun/ });

async function cleanup() {
  await withTestDb((db) =>
    db.query('DELETE FROM admin_users WHERE email = ANY($1)', [[RESET_EMAIL, NEW_ADMIN_EMAIL]]),
  );
}

/** Akun uji + token reset yang hash-nya disimpan langsung (email tidak dikirim di e2e). */
async function seedResetAccount() {
  const token = randomBytes(32).toString('base64url');
  const hash = createHash('sha256').update(token).digest('hex');
  const passwordHash = await bcrypt.hash(OLD_PASSWORD, 4);
  await withTestDb(async (db) => {
    const { rows } = await db.query(
      `INSERT INTO admin_users (email, password_hash, must_change_password)
       VALUES ($1, $2, false) RETURNING id`,
      [RESET_EMAIL, passwordHash],
    );
    await db.query(
      `INSERT INTO admin_password_resets (admin_user_id, token_hash, expires_at)
       VALUES ($1, $2, now() + interval '30 minutes')`,
      [rows[0].id, hash],
    );
  });
  return token;
}

test.describe('Admin: lupa password & akses admin', () => {
  test.beforeEach(cleanup);
  test.afterAll(cleanup);

  test('@ 360: tautan lupa password, link dari email, lalu masuk dengan password baru', async ({
    page,
  }) => {
    await page.setExtraHTTPHeaders({ 'x-forwarded-for': '10.70.0.1' });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/admin/login');
    await page.getByRole('link', { name: 'Lupa password?' }).click();
    await expect(page).toHaveURL(/\/admin\/lupa-password$/);
    await page.getByLabel('Email').fill('tidak-terdaftar@survei.test');
    await page.getByRole('button', { name: 'Kirim link reset' }).click();
    await expect(page.getByRole('status')).toContainText('link untuk membuat password baru');

    const token = await seedResetAccount();
    await page.goto(`/admin/reset-password?token=${token}`);
    await expect(page.getByRole('heading', { name: 'Buat password baru' })).toBeVisible();
    await expect(page.getByText(RESET_EMAIL)).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/reset-password$/); // token tidak tertinggal di URL

    await page.getByLabel('Password baru', { exact: true }).fill(NEW_PASSWORD);
    await page.getByLabel('Ulangi password baru').fill('beda-password-123');
    await page.getByRole('button', { name: 'Simpan password baru' }).click();
    await expect(page.getByRole('alert')).toContainText('belum sama');

    await page.getByLabel('Ulangi password baru').fill(NEW_PASSWORD);
    await page.getByRole('button', { name: 'Simpan password baru' }).click();
    await expect(page).toHaveURL(/\/admin\/login\?reset=1$/);
    await expect(page.getByRole('status')).toContainText('Password baru sudah tersimpan');

    await page.getByLabel('Email').fill(RESET_EMAIL);
    await page.getByLabel('Password').fill(NEW_PASSWORD);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/admin$/);

    // Link yang sama tidak bisa dipakai dua kali.
    await page.goto(`/admin/reset-password?token=${token}`);
    await expect(page.getByRole('heading', { name: 'Link tidak berlaku' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Minta link baru' })).toBeVisible();
  });

  test('@ 1280: tambah admin, admin baru wajib ganti password, lalu dinonaktifkan', async ({
    browser,
    page,
  }) => {
    await page.context().addCookies(await loginAdminCookies(browser));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/admin/akun');
    await page.getByRole('link', { name: 'Akses admin', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Akses Admin' })).toBeVisible();

    await page.getByRole('button', { name: 'Tambah admin' }).click();
    await page.getByLabel('Email').fill(NEW_ADMIN_EMAIL);
    await page.getByLabel('Password sementara').fill(TEMP_PASSWORD);
    await page.getByRole('button', { name: 'Simpan akun' }).click();
    const row = adminList(page).getByRole('listitem').filter({ hasText: NEW_ADMIN_EMAIL });
    await expect(row).toContainText('Belum ganti password');

    const other = await browser.newContext({ viewport: { width: 360, height: 740 } });
    const newAdmin = await other.newPage();
    await newAdmin.setExtraHTTPHeaders({ 'x-forwarded-for': '10.70.0.2' });
    await newAdmin.goto('/admin/login');
    await newAdmin.getByLabel('Email').fill(NEW_ADMIN_EMAIL);
    await newAdmin.getByLabel('Password').fill(TEMP_PASSWORD);
    await newAdmin.getByRole('button', { name: 'Masuk' }).click();
    // Login selalu ke Dashboard (commit 4cba343), termasuk akun yang wajib ganti password.
    await expect(newAdmin).toHaveURL(/\/admin$/);

    // Di HP: menu bawah Lainnya > Akun, lalu tab Akses admin.
    const bottomNav = newAdmin.getByRole('navigation', { name: 'Menu admin (bawah)' });
    await bottomNav.getByRole('button', { name: 'Lainnya', exact: true }).click();
    await bottomNav.getByRole('link', { name: 'Akun', exact: true }).click();
    await newAdmin.getByRole('link', { name: 'Akses admin', exact: true }).click();
    await expect(newAdmin.getByRole('heading', { name: 'Akses Admin' })).toBeVisible();
    await expect(newAdmin.getByRole('listitem').filter({ hasText: NEW_ADMIN_EMAIL })).toContainText(
      'Anda',
    );

    await row.getByRole('button', { name: 'Nonaktifkan' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Nonaktifkan' }).click();
    await expect(row).toContainText('Nonaktif');
    await expect(row.getByRole('button', { name: 'Aktifkan lagi' })).toBeVisible();

    await newAdmin.reload();
    await expect(newAdmin).toHaveURL(/\/admin\/login(\?|$)/);
    await other.close();
  });
});
