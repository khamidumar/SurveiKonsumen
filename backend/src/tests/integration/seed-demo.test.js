import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { DEMO_SPECS, deleteDemoRespondents, runDemoSeed } from '../../../db/lib/seed-demo.js';
import { getPool } from '../../db/pool.js';
import { readWorkbook, sheetRows } from '../helpers/admin-data.js';
import { api, ensureAdmin, resetLimits } from '../helpers/app.js';
import { clearRespondents, q } from '../helpers/db.js';

const url = () => process.env.DATABASE_URL;

async function withClient(fn) {
  const client = await getPool().connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

beforeAll(async () => {
  await clearRespondents();
  await q("DELETE FROM products WHERE kode LIKE 'DMP%'");
  for (let i = 1; i <= 8; i += 1) {
    await q(
      `INSERT INTO products (kode, grup, nama, kategori, harga_normal, harga_diskon,
         rating, jumlah_terjual, kriteria)
       VALUES ($1, 'GDM', $2, 'Fashion', $3, NULL, 4.5, 10, 'HARGA_NORMAL')`,
      [`DMP${i}`, `Produk Demo ${i}`, 10000 * i],
    );
  }
});
afterAll(async () => {
  await withClient(deleteDemoRespondents);
  await q("DELETE FROM products WHERE kode LIKE 'DMP%'");
});

describe('db:seed:demo', () => {
  it('ditolak tanpa --yes, di produksi, atau di database lain', async () => {
    await withClient(async (client) => {
      await expect(runDemoSeed(client, { yes: false, databaseUrl: url() })).rejects.toThrow(
        '--yes',
      );
      await expect(
        runDemoSeed(client, { yes: true, databaseUrl: url(), nodeEnv: 'production' }),
      ).rejects.toThrow('production');
      await expect(
        runDemoSeed(client, { yes: true, databaseUrl: 'postgresql://x@localhost/survei' }),
      ).rejects.toThrow('tidak diizinkan');
    });
    const { rows } = await q('SELECT count(*)::int AS n FROM respondents');
    expect(rows[0].n).toBe(0);
  });

  it('12 responden beragam, idempoten, tidak menyentuh responden asli', async () => {
    const { rows: real } = await q(
      `INSERT INTO respondents (token_hash, resume_code, nama, tanggal_lahir, usia, pendapatan, paylater, seed)
       VALUES (repeat('a', 64), 'ABCD2345', 'Asli', '2000-01-01', 26, '1_3JT', 'SESEKALI', 1) RETURNING id`,
    );
    const first = await withClient((c) => runDemoSeed(c, { yes: true, databaseUrl: url() }));
    const second = await withClient((c) => runDemoSeed(c, { yes: true, databaseUrl: url() }));
    expect(first).toEqual({ deleted: 0, respondents: 12, orders: 6 });
    expect(second).toEqual({ deleted: 12, respondents: 12, orders: 6 });

    const { rows } = await q(
      `SELECT status, count(*)::int AS n FROM respondents WHERE resume_code LIKE 'DEMO%'
        GROUP BY status ORDER BY status`,
    );
    const expected = {};
    for (const s of DEMO_SPECS) expected[s.status] = (expected[s.status] ?? 0) + 1;
    expect(Object.fromEntries(rows.map((r) => [r.status, r.n]))).toEqual(expected);
    const { rows: profile } = await q(
      `SELECT count(DISTINCT pendapatan)::int AS income, count(DISTINCT paylater)::int AS paylater,
              count(*) FILTER (WHERE pendapatan IS NULL OR paylater IS NULL)::int AS missing
         FROM respondents WHERE resume_code LIKE 'DEMO%'`,
    );
    expect(profile[0]).toEqual({ income: 6, paylater: 6, missing: 0 });
    const { rows: still } = await q('SELECT id FROM respondents WHERE id = $1', [real[0].id]);
    expect(still).toHaveLength(1);
    await q('DELETE FROM respondents WHERE id = $1', [real[0].id]);
  });

  it('ekspor data demo: nama berawalan = + - @ tab CR diberi awalan kutip', async () => {
    await withClient((c) => runDemoSeed(c, { yes: true, databaseUrl: url() }));
    resetLimits();
    const admin = await ensureAdmin();
    const res = await api()
      .get('/api/admin/export?scope=all')
      .set('Cookie', admin.cookie)
      .responseType('blob');
    expect(res.status).toBe(200);
    const wb = await readWorkbook(res.body);
    const names = sheetRows(wb, 'Data_Responden')
      .slice(1)
      .map((r) => r[1]);
    expect(names).toHaveLength(12);
    for (const token of ['=', '+', '-', '@', '\t', '\r']) {
      // XML menormalkan CR menjadi LF saat file dibaca; awalan kutip tetap ada.
      const variants = token === '\r' ? ['\r', '\n'] : [token];
      expect(
        names.some((n) => variants.some((v) => n.startsWith(`'${v}Responden`))),
        token,
      ).toBe(true);
    }
    expect(names.every((n) => !/^[=+\-@\t\r]/.test(n))).toBe(true);
    const meta = sheetRows(wb, 'Log_Perilaku')
      .slice(1)
      .map((r) => r[6])
      .filter(Boolean);
    expect(meta.some((m) => m.includes('HYPERLINK'))).toBe(true);
    const items = sheetRows(wb, 'Detail_Item_Belanja').slice(1);
    expect(items.some((r) => r[3].startsWith("'=Produk"))).toBe(true);
    expect(items.every((r) => !/^[=+\-@\t\r]/.test(r[2]) && !/^[=+\-@\t\r]/.test(r[3]))).toBe(true);
  });
});
