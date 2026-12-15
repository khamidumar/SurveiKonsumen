import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  completedShopper,
  readWorkbook,
  sheetRows,
  useAdminDataFixtures,
} from '../helpers/admin-data.js';
import { api, resetLimits } from '../helpers/app.js';
import { clearRespondents, q } from '../helpers/db.js';
import {
  likertFor,
  removeInstrument,
  saveAnswers,
  seedInstrument,
} from '../helpers/profile-data.js';
import { shopper } from '../helpers/shop.js';

const ctx = useAdminDataFixtures();
beforeAll(seedInstrument);
afterAll(async () => {
  await clearRespondents();
  await removeInstrument();
});

const getJson = (path) => api().get(path).set('Cookie', ctx.admin.cookie);
const getFile = (path) => getJson(path).responseType('blob');
const list = async (query = '') => (await getJson(`/api/admin/export/respondents?${query}`)).body;

const code = async (id) => {
  const { rows } = await q('SELECT seq FROM respondents WHERE id = $1', [id]);
  return `R-${String(rows[0].seq).padStart(5, '0')}`;
};

/**
 * Tiga responden berbeda profil: `a` selesai dengan kecenderungan tertinggi Pemburu harga,
 * `b` bermasalah (duplikat), `c` baru daftar.
 */
async function seed() {
  const a = await completedShopper({ nama: 'Ani' });
  await saveAnswers(a.id, likertFor('H'));
  await q(
    `UPDATE respondents SET gender = 'PEREMPUAN', usia = 22, pendapatan = '1_3JT',
            paylater = 'AKTIF_SERING', started_at = '2026-12-02T03:00:00Z',
            finished_at = '2026-12-02T03:10:00Z' WHERE id = $1`,
    [a.id],
  );
  const b = await shopper({ status: 'SURVEYING' });
  await q(
    `UPDATE respondents SET nama = 'Budi', usia = 35, dup_flag = true,
            started_at = '2026-12-10T03:00:00Z' WHERE id = $1`,
    [b.id],
  );
  const c = await shopper({ status: 'REGISTERED' });
  await q(
    `UPDATE respondents SET nama = 'Cici', gender = 'PEREMPUAN', usia = 50,
            started_at = '2026-12-12T03:00:00Z' WHERE id = $1`,
    [c.id],
  );
  const preview = await shopper();
  await q('UPDATE respondents SET is_preview = true WHERE id = $1', [preview.id]);
  return { a, b, c };
}

describe('GET /api/admin/export/respondents', () => {
  it('tanpa filter: semua responden asli dengan kolom yang dibutuhkan', async () => {
    const { a } = await seed();
    const body = await list();
    expect(body.pagination).toEqual({ page: 1, pageSize: 20, total: 3, totalPages: 1 });
    expect(body.items.map((r) => r.nama)).toEqual(['Ani', 'Budi', 'Cici']);
    expect(body.items[0]).toMatchObject({
      id: a.id,
      idResponden: await code(a.id),
      usia: 22,
      gender: 'PEREMPUAN',
      status: 'COMPLETED',
    });
    expect(
      body.items[0].tertinggi === null || typeof body.items[0].tertinggi.code === 'string',
    ).toBe(true);
    expect(body.items[2].tertinggi).toBeNull();
  });

  it('setiap filter menyaring, dan bisa digabung', async () => {
    await seed();
    for (const [query, names] of [
      ['status=COMPLETED', ['Ani']],
      ['gender=PEREMPUAN', ['Ani', 'Cici']],
      ['usia=30_39', ['Budi']],
      ['pendapatan=1_3JT', ['Ani']],
      ['paylater=AKTIF_SERING', ['Ani']],
      ['dateFrom=2026-12-10', ['Budi', 'Cici']],
      ['dateTo=2026-12-10', ['Ani', 'Budi']],
      ['excludeFlagged=true', ['Ani', 'Cici']],
      ['gender=PEREMPUAN&status=REGISTERED', ['Cici']],
      ['usia=25_29', []],
    ]) {
      const body = await list(query);
      expect(
        body.items.map((r) => r.nama),
        query,
      ).toEqual(names);
      expect(body.pagination.total, query).toBe(names.length);
    }
  });

  it('kecenderungan = kecenderungan tertinggi responden', async () => {
    const { a } = await seed();
    expect((await list()).items[0].tertinggi).toEqual({ code: 'H', score: 100 });
    expect((await list('kecenderungan=H')).items.map((r) => r.id)).toEqual([a.id]);
    expect((await list('kecenderungan=W')).items).toEqual([]);
  });

  it('pagination', async () => {
    await seed();
    const body = await list('pageSize=2&page=2');
    expect(body.items.map((r) => r.nama)).toEqual(['Cici']);
    expect(body.pagination).toEqual({ page: 2, pageSize: 2, total: 3, totalPages: 2 });
  });

  it('401 tanpa sesi, 400 untuk filter salah', async () => {
    expect((await api().get('/api/admin/export/respondents')).status).toBe(401);
    expect((await api().get('/api/admin/export/data-summary')).status).toBe(401);
    expect((await getJson('/api/admin/export/respondents?gender=X')).status).toBe(400);
  });
});

describe('ekspor mengikuti filter yang sama dengan daftar', () => {
  it('8 sheet hanya berisi responden yang cocok; kamus tidak disaring', async () => {
    const { a } = await seed();
    const query = 'gender=PEREMPUAN&status=COMPLETED';
    const res = await getFile(`/api/admin/export?${query}`);
    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toMatch(
      /filename="Data Survei Lengkap - Selesai, Perempuan \(\d{2}-\d{2}-\d{4} \d{2}\.\d{2}\)\.xlsx"/,
    );
    const wb = await readWorkbook(res.body);
    const id = await code(a.id);
    for (const sheet of [
      'Data_Responden',
      'Jawaban_Survei',
      'Transaksi_Belanja',
      'Detail_Item_Belanja',
      'Log_Perilaku',
      'Katalog_Ditampilkan',
    ]) {
      const ids = new Set(
        sheetRows(wb, sheet)
          .slice(1)
          .map((r) => r[0]),
      );
      expect([...ids], sheet).toEqual([id]);
    }
    expect(sheetRows(wb, 'Kamus_Produk').length).toBeGreaterThan(2);
    expect(sheetRows(wb, 'Kamus_Soal').length).toBeGreaterThan(2);
    const { rows } = await q(
      "SELECT detail FROM audit_logs WHERE action = 'ADMIN_EXPORT' ORDER BY id DESC LIMIT 1",
    );
    expect(rows[0].detail).toEqual({
      scope: 'data',
      format: 'xlsx',
      sheet: null,
      filters: { status: 'COMPLETED', gender: 'PEREMPUAN', excludeFlagged: false },
    });
  });

  it('CSV mengikuti filter; tidak ada yang cocok → hanya header', async () => {
    await seed();
    const res = await getFile(
      '/api/admin/export?format=csv&sheet=Data_Responden&excludeFlagged=true',
    );
    expect(res.headers['content-disposition']).toMatch(
      /filename="Data_Responden - Tanpa data bermasalah \(.*\)\.csv"/,
    );
    const text = res.body.toString('utf8');
    expect(text).toContain('Ani');
    expect(text).not.toContain('Budi');

    const none = await getFile('/api/admin/export?format=csv&sheet=Log_Perilaku&usia=25_29');
    expect(none.status).toBe(200);
    expect(none.body.toString('utf8').trim().split('\r\n')).toHaveLength(1);
  });
});

describe('GET /api/admin/export/data-summary (rangkuman dari menu Data & Ekspor)', () => {
  it('angka mengikuti filter dan ada sheet Daftar_Responden', async () => {
    const { a } = await seed();
    const res = await getFile('/api/admin/export/data-summary?gender=PEREMPUAN');
    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toMatch(
      /filename="Rangkuman Survei - Perempuan \(\d{2}-\d{2}-\d{4} \d{2}\.\d{2}\)\.xlsx"/,
    );
    const wb = await readWorkbook(res.body);
    expect(wb.worksheets.map((w) => w.name)).toEqual([
      'Ringkasan',
      'Daftar_Responden',
      'Tipe_Pembeli',
      'Catatan',
    ]);
    const overview = sheetRows(wb, 'Ringkasan');
    const value = (label) => overview.find((r) => r[0] === label)?.[1];
    expect(value('Filter')).toBe('Jenis kelamin: Perempuan');
    expect(value('Responden mendaftar')).toBe(2);
    expect(value('Responden selesai')).toBe(1);
    expect(value('Flag duplikat')).toBe(0);
    expect(value('Checkout')).toBe(1);

    const rows = sheetRows(wb, 'Daftar_Responden');
    const head = rows.findIndex((r) => r[0] === 'No');
    expect(rows[head]).toEqual([
      'No',
      'ID',
      'Nama',
      'Usia',
      'Status',
      'Kecenderungan belanja',
      'Kecenderungan tertinggi',
      'Kecenderungan terendah',
      'Kriteria dominan dibeli',
    ]);
    const data = rows.slice(head + 1);
    expect(data.map((r) => r[2])).toEqual(['Ani', 'Cici']);
    expect(data[0].slice(0, 5)).toEqual([1, await code(a.id), 'Ani', 22, 'Selesai']);
    expect(data[0][5]).toBe('Pemburu harga');
    expect(data[0][6]).toBe('Pemburu harga (100)');
    expect(data[1].slice(5)).toEqual(['Belum cukup data', '-', '-', '-']);
  });

  it('nama berbahaya diberi kutip, 429 setelah 5 ekspor', async () => {
    await completedShopper({ nama: '=SUM(A1)' });
    resetLimits();
    const res = await getFile('/api/admin/export/data-summary');
    const wb = await readWorkbook(res.body);
    expect(sheetRows(wb, 'Daftar_Responden').flat()).toContain("'=SUM(A1)");
    for (let i = 0; i < 4; i += 1) {
      expect((await getFile('/api/admin/export/data-summary')).status).toBe(200);
    }
    expect((await getJson('/api/admin/export/data-summary')).status).toBe(429);
  });
});

describe('GET /api/admin/export/guide (panduan kecenderungan)', () => {
  it('xlsx tanpa data responden, teks soal dari database, tercatat di audit', async () => {
    await completedShopper({ nama: 'Rahasia Sekali' });
    const res = await getFile('/api/admin/export/guide');
    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toMatch(/filename="Panduan Kecenderungan\.xlsx"/);
    const wb = await readWorkbook(res.body);
    expect(wb.worksheets).toHaveLength(9);
    const all = wb.worksheets.flatMap((s) => sheetRows(wb, s.name).flat()).join('\n');
    expect(all).not.toContain('Rahasia Sekali');
    const { rows: questions } = await q(
      "SELECT text FROM questions WHERE code = 'V14_2' AND is_current = true",
    );
    expect(all).toContain(questions[0].text);
    const { rows } = await q(
      "SELECT detail FROM audit_logs WHERE action = 'ADMIN_EXPORT' ORDER BY created_at DESC LIMIT 1",
    );
    expect(rows[0].detail).toMatchObject({ scope: 'guide', format: 'xlsx' });
  });
});
