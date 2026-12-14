import { describe, expect, it } from 'vitest';

import {
  completedShopper,
  readWorkbook,
  sheetRows,
  useAdminDataFixtures,
} from '../helpers/admin-data.js';
import { api, resetLimits } from '../helpers/app.js';
import { q } from '../helpers/db.js';
import { shopper } from '../helpers/shop.js';

const ctx = useAdminDataFixtures();

const get = (path) => api().get(path).set('Cookie', ctx.admin.cookie).responseType('blob');
const allText = (wb) =>
  wb.worksheets.flatMap((w) => sheetRows(wb, w.name).flat().map(String)).join('\n');
const labelValue = (rows, label) => rows.find((r) => r[0] === label)?.[1];
const beside = (rows, label) => {
  const row = rows.find((r) => r.includes(label));
  return row?.[row.indexOf(label) + 1];
};

describe('GET /api/admin/respondents/:id/export (rangkuman responden)', () => {
  it('berisi nama, profil, tipe, skor, dan belanja tanpa tanggal lahir', async () => {
    const s = await completedShopper(); // nama = '=SUM(A1)'
    const res = await get(`/api/admin/respondents/${s.id}/export`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('spreadsheetml');
    expect(res.headers['content-disposition']).toMatch(
      /^attachment; filename="Rangkuman R-\d{5} - =SUM\(A1\) \(\d{2}-\d{2}-\d{4}\)\.xlsx"$/,
    );
    const wb = await readWorkbook(res.body);
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Ringkasan', 'Belanja']);

    const { rows } = await q(
      `SELECT r.seq, r.tanggal_lahir::text AS lahir, o.saldo_awal, o.total_belanja,
              o.total_ongkir, o.sisa_saldo, o.jumlah_item
         FROM respondents r JOIN orders o ON o.respondent_id = r.id WHERE r.id = $1`,
      [s.id],
    );
    const db = rows[0];
    const overview = sheetRows(wb, 'Ringkasan');
    expect(labelValue(overview, 'ID responden')).toBe(`R-${String(db.seq).padStart(5, '0')}`);
    expect(beside(overview, 'Status')).toBe('Selesai');
    expect(beside(overview, 'Jenis kelamin')).toBe('Laki-laki');
    expect(overview.find((r) => r[0] === 'Kecenderungan')).toBeTruthy();

    const shop = sheetRows(wb, 'Belanja');
    expect(labelValue(shop, 'Saldo awal')).toBe(Number(db.saldo_awal));
    expect(labelValue(shop, 'Total bayar')).toBe(Number(db.total_belanja));
    expect(labelValue(shop, 'Total ongkir')).toBe(Number(db.total_ongkir));
    expect(labelValue(shop, 'Sisa saldo')).toBe(Number(db.sisa_saldo));
    expect(labelValue(shop, 'Total barang') + labelValue(shop, 'Total ongkir')).toBe(
      Number(db.total_belanja),
    );
    const head = shop.findIndex((r) => r[0] === 'Kode');
    const items = shop.slice(head + 1).filter((r) => r[0] !== 'Total');
    expect(items).toHaveLength(db.jumlah_item > 0 ? items.length : 0);
    expect(items.length).toBeGreaterThan(0);
    expect(items.reduce((sum, r) => sum + r[6], 0)).toBe(
      Number(db.total_belanja) - Number(db.total_ongkir),
    );
    for (const row of items) expect(Number.isInteger(row[5])).toBe(true);

    // Nama ikut (aman formula: '=SUM(A1)' diberi awalan kutip); tanggal lahir tidak boleh ada.
    expect(beside(overview, 'Nama')).toBe("'=SUM(A1)");
    const text = allText(wb);
    expect(text).not.toContain(db.lahir);
    expect(text).not.toContain('Tanggal lahir');
  });

  it('responden yang belum checkout: sheet Belanja menyatakannya', async () => {
    const s = await shopper();
    const wb = await readWorkbook((await get(`/api/admin/respondents/${s.id}/export`)).body);
    expect(sheetRows(wb, 'Belanja').flat()).toContain('Responden ini belum checkout.');
  });

  it('404 untuk id yang tidak ada, audit log mencatat id tanpa PII', async () => {
    const missing = await api()
      .get('/api/admin/respondents/00000000-0000-4000-8000-000000000000/export')
      .set('Cookie', ctx.admin.cookie);
    expect(missing.status).toBe(404);

    const s = await shopper();
    await get(`/api/admin/respondents/${s.id}/export`);
    const { rows } = await q(
      "SELECT detail FROM audit_logs WHERE action = 'ADMIN_EXPORT' ORDER BY id DESC LIMIT 1",
    );
    expect(rows[0].detail).toEqual({ scope: 'respondent', format: 'xlsx', respondentId: s.id });
  });
});

describe('GET /api/admin/export/summary (rangkuman dashboard)', () => {
  it('3 sheet: ringkasan progres, tipe pembeli, catatan; angka sama dengan dashboard', async () => {
    await completedShopper();
    await shopper({ status: 'SURVEYING' });
    const preview = await shopper();
    await q('UPDATE respondents SET is_preview = true WHERE id = $1', [preview.id]);

    const res = await get('/api/admin/export/summary?groupBy=gender');
    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toMatch(
      /filename="Rangkuman Dashboard \(\d{2}-\d{2}-\d{4} \d{2}\.\d{2}\)\.xlsx"/,
    );
    const wb = await readWorkbook(res.body);
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Ringkasan', 'Tipe_Pembeli', 'Catatan']);

    const stats = (await api().get('/api/admin/stats').set('Cookie', ctx.admin.cookie)).body;
    const overview = sheetRows(wb, 'Ringkasan');
    expect(labelValue(overview, 'Responden mendaftar')).toBe(stats.respondents.total);
    expect(labelValue(overview, 'Responden selesai')).toBe(stats.respondents.completed);
    expect(labelValue(overview, 'Checkout')).toBe(stats.funnel.completed);
    expect(labelValue(overview, 'Flag duplikat')).toBe(stats.respondents.dupFlag);

    const tipe = sheetRows(wb, 'Tipe_Pembeli').flat().map(String);
    expect(tipe.some((c) => c.startsWith('Sebaran tipe pembeli'))).toBe(true);
    expect(tipe).toContain('Total responden dihitung');
    expect(tipe.some((c) => c.includes('menurut jenis kelamin'))).toBe(true);
    expect(tipe).toContain('Laki-laki (sampel kecil)');
    expect(allText(wb)).not.toContain('SUM(A1)');
  });

  it('filter tanpa responden cocok tetap menghasilkan berkas valid', async () => {
    await completedShopper();
    const res = await get('/api/admin/export/summary?gender=PEREMPUAN');
    expect(res.status).toBe(200);
    const wb = await readWorkbook(res.body);
    expect(sheetRows(wb, 'Tipe_Pembeli').flat().map(String)).toContain('Total responden dihitung');
  });

  it('400 untuk parameter tidak valid, audit log memuat filter, 429 setelah 5 ekspor', async () => {
    for (const query of ['groupBy=salah', 'gender=X', 'foo=bar']) {
      const res = await api()
        .get(`/api/admin/export/summary?${query}`)
        .set('Cookie', ctx.admin.cookie);
      expect(res.status, query).toBe(400);
    }
    resetLimits();
    expect((await get('/api/admin/export/summary?usia=25_29&groupBy=usia')).status).toBe(200);
    const { rows } = await q(
      "SELECT detail FROM audit_logs WHERE action = 'ADMIN_EXPORT' ORDER BY id DESC LIMIT 1",
    );
    expect(rows[0].detail).toMatchObject({
      scope: 'summary',
      filters: { usia: '25_29', groupBy: 'usia' },
    });
    for (let i = 0; i < 4; i += 1) {
      expect((await get('/api/admin/export/summary')).status).toBe(200);
    }
    const limited = await api().get('/api/admin/export/summary').set('Cookie', ctx.admin.cookie);
    expect(limited.status).toBe(429);
  });
});
