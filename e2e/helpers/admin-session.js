import { expect } from '@playwright/test';
import bcrypt from 'bcryptjs';

import { withTestDb } from './db.js';
import { E2E_BASE_URL } from './e2e-env.js';

let cachedCookies = null;

export function adminCredentials() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error('ADMIN_EMAIL/ADMIN_PASSWORD harus ada di .env untuk e2e admin.');
  }
  return { email, password };
}

/** Pulihkan akun admin tes ke password .env (tanpa paksa ganti, tanpa kunci). */
export async function resetAdminAccount({ mustChangePassword = false } = {}) {
  const { email, password } = adminCredentials();
  const passwordHash = await bcrypt.hash(password, 12);
  await withTestDb((db) =>
    db.query(
      `INSERT INTO admin_users (email, password_hash, must_change_password)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE
         SET password_hash = EXCLUDED.password_hash,
             must_change_password = EXCLUDED.must_change_password,
             failed_login_count = 0, locked_until = NULL`,
      [email, passwordHash, mustChangePassword],
    ),
  );
}

/**
 * Login admin via API dan kembalikan cookie sesinya. Di-cache per worker karena login
 * dibatasi 5×/menit per IP; sesi JWT tetap sah walau cookie dihapus oleh tombol Keluar.
 */
export async function loginAdminCookies(browser) {
  if (cachedCookies) return cachedCookies;
  await resetAdminAccount();
  const { email, password } = adminCredentials();
  const context = await browser.newContext({ baseURL: E2E_BASE_URL });
  const res = await context.request.post('/api/admin/auth/login', {
    data: { email, password },
    headers: { origin: E2E_BASE_URL },
  });
  expect(res.ok(), `admin login gagal: ${res.status()}`).toBeTruthy();
  cachedCookies = (await context.cookies()).map(({ name, value, domain, path }) => ({
    name,
    value,
    domain,
    path,
  }));
  await context.close();
  return cachedCookies;
}
