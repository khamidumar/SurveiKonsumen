import bcrypt from 'bcryptjs';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { runSeed } from '../../../db/lib/seed.js';
import * as adminUsers from '../../repositories/admin-user.repo.js';
import { q } from '../helpers/db.js';

const ADMIN_EMAIL = 'seed-test@survei.test';
const ADMIN_PASSWORD = 'kata-sandi-uji-123';

async function counts() {
  const { rows } = await q(
    `SELECT (SELECT count(*)::int FROM questions WHERE is_current) AS questions,
            (SELECT count(*)::int FROM products) AS products,
            (SELECT count(*)::int FROM settings) AS settings,
            (SELECT count(*)::int FROM admin_users WHERE email = $1) AS admins`,
    [ADMIN_EMAIL],
  );
  return rows[0];
}

describe('seed idempoten', () => {
  let client;
  let first;
  let second;

  beforeAll(async () => {
    client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    await runSeed(client, { adminEmail: ADMIN_EMAIL, adminPassword: ADMIN_PASSWORD });
    first = await counts();
    await runSeed(client, { adminEmail: ADMIN_EMAIL, adminPassword: ADMIN_PASSWORD });
    second = await counts();
  }, 60_000);

  afterAll(async () => {
    await client.end();
  });

  it('menghasilkan 10 soal, 30 produk, 1 setting, dan 1 admin', () => {
    expect(first).toEqual({ questions: 10, products: 30, settings: 1, admins: 1 });
  });

  it('tidak menambah data saat dijalankan ulang', () => {
    expect(second).toEqual(first);
  });

  it('menyimpan password admin sebagai hash bcrypt cost 12', async () => {
    const admin = await adminUsers.findByEmail(client, ADMIN_EMAIL);
    expect(admin.mustChangePassword).toBe(true);
    expect(admin.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(admin.passwordHash).not.toContain(ADMIN_PASSWORD);
    await expect(bcrypt.compare(ADMIN_PASSWORD, admin.passwordHash)).resolves.toBe(true);
  });

  it('tidak menimpa data yang sudah diubah admin', async () => {
    await q(`UPDATE products SET nama = 'Diubah Admin' WHERE kode = 'P1A'`);
    await runSeed(client, { adminEmail: ADMIN_EMAIL, adminPassword: ADMIN_PASSWORD });
    const { rows } = await q(`SELECT nama FROM products WHERE kode = 'P1A'`);
    expect(rows[0].nama).toBe('Diubah Admin');
    await q(`UPDATE products SET nama = 'Kemeja Flanel Kotak Alfa' WHERE kode = 'P1A'`);
  });

  it('gagal jelas bila ADMIN_PASSWORD kurang dari 10 karakter', async () => {
    await expect(
      runSeed(client, { adminEmail: ADMIN_EMAIL, adminPassword: 'pendek' }),
    ).rejects.toThrow(/minimal 10 karakter/);
  });
});
