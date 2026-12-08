import bcrypt from 'bcryptjs';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { runSeed } from '../../../db/lib/seed.js';
import * as adminUsers from '../../repositories/admin-user.repo.js';
import { q } from '../helpers/db.js';

const ADMIN_EMAIL = 'seed-test@survei.test';
const ADMIN_PASSWORD = 'kata-sandi-uji-123';
/** Kode instrumen V01_1 … V20_3 (soal uji integrasi lain memakai kode Qnn). */
const INSTRUMENT_CODE = '^V[0-9]{2}_[0-9]$';

async function counts() {
  const { rows } = await q(
    `SELECT (SELECT count(*)::int FROM questions WHERE is_current AND code ~ $2) AS questions,
            (SELECT count(*)::int FROM products) AS products,
            (SELECT count(*)::int FROM settings) AS settings,
            (SELECT count(*)::int FROM admin_users WHERE email = $1) AS admins`,
    [ADMIN_EMAIL, INSTRUMENT_CODE],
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

  it('menghasilkan 60 soal instrumen, 30 produk, 1 setting, dan 1 admin', () => {
    expect(first).toEqual({ questions: 60, products: 30, settings: 1, admins: 1 });
  });

  it('instrumen: 40 Likert berlabel 1–6, 20 pilihan A–F dengan opsi lain F, 6 bagian', async () => {
    const { rows } = await q(
      `SELECT type, count(*)::int AS n, count(DISTINCT section)::int AS sections,
              bool_and(CASE WHEN type = 'CHOICE'
                            THEN jsonb_array_length(options) = 6 AND other_option = 6
                                 AND labels IS NULL
                            ELSE options IS NULL AND labels ->> '6' = 'Sangat Setuju' END) AS ok
         FROM questions WHERE is_current AND code ~ $1 GROUP BY type ORDER BY type`,
      [INSTRUMENT_CODE],
    );
    expect(rows).toEqual([
      { type: 'CHOICE', n: 20, sections: 6, ok: true },
      { type: 'LIKERT', n: 40, sections: 6, ok: true },
    ]);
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
