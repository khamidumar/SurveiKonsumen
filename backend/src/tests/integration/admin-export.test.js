import { describe, expect, it } from 'vitest';

import { EXPORT_SHEET_NAMES } from '@survei/shared/constants.js';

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

const exportReq = (query) =>
  api().get(`/api/admin/export?${query}`).set('Cookie', ctx.admin.cookie).responseType('blob');

describe('GET /api/admin/export (xlsx)', () => {
  it('Jawaban_Survei: pilihan ganda = huruf, kolom _Lain berisi isian aman formula, Kamus_Soal lengkap', async () => {
    await q("DELETE FROM questions WHERE code = 'EXC1'");
    const { rows } = await q(
      `INSERT INTO questions (code, text, sort_order, type, section, options, other_option)
       VALUES ('EXC1', 'Soal pilihan ekspor', 9003, 'CHOICE', 'Bagian Ekspor', $1::jsonb, 3)
       RETURNING id`,
      [JSON.stringify(['Satu', 'Dua', 'Lainnya'])],
    );
    try {
      const s = await completedShopper();
      await q(
        `INSERT INTO answers (respondent_id, question_id, value, other_text, question_text_snap)
         VALUES ($1, $2, 3, '=1+1', 'Soal pilihan ekspor')`,
        [s.id, rows[0].id],
      );
      const wb = await readWorkbook((await exportReq('status=COMPLETED')).body);
      const [head, row] = sheetRows(wb, 'Jawaban_Survei');
      expect(head.slice(-4)).toEqual(['Soal_EXQ1', 'Soal_EXQ2', 'Soal_EXC1', 'Soal_EXC1_Lain']);
      expect(row.slice(-4)).toEqual([1, 2, 'C', "'=1+1"]);

      const kamus = sheetRows(wb, 'Kamus_Soal');
      const col = (name) => kamus[0].indexOf(name);
      const exc = kamus.find((r) => r[0] === 'EXC1');
      expect([
        exc[col('Jenis')],
        exc[col('Bagian')],
        exc[col('Opsi_C')],
        exc[col('Opsi_Lain')],
      ]).toEqual(['Pilihan ganda', 'Bagian Ekspor', 'Lainnya', 'C']);
      expect(kamus.find((r) => r[0] === 'EXQ1')[col('Jenis')]).toBe('Skala Likert');
    } finally {
      await q('DELETE FROM answers WHERE question_id = $1', [rows[0].id]);
      await q("DELETE FROM questions WHERE code = 'EXC1'");
    }
  });

  it('8 sheet sesuai PRD §11, header beku + autofilter, nilai dari snapshot, aman formula', async () => {
    const s = await completedShopper();
    // Data setelah checkout tidak boleh mengubah ekspor: harga produk berubah.
    await q(
      "UPDATE products SET harga_normal = 999999, harga_diskon = NULL WHERE kode LIKE 'SHP%'",
    );
    await shopper({ status: 'SURVEYING' }); // tidak ikut scope completed
    const preview = await shopper();
    await q('UPDATE respondents SET is_preview = true WHERE id = $1', [preview.id]);

    const res = await exportReq('status=COMPLETED');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('spreadsheetml');
    expect(res.headers['content-disposition']).toMatch(
      /attachment; filename="Data Survei Lengkap - Selesai \(\d{2}-\d{2}-\d{4} \d{2}\.\d{2}\)\.xlsx"/,
    );
    const wb = await readWorkbook(res.body);
    expect(wb.worksheets.map((w) => w.name)).toEqual(EXPORT_SHEET_NAMES);
    for (const sheet of wb.worksheets) {
      expect(sheet.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 });
      expect(sheet.autoFilter).toBeTruthy();
    }

    const { rows: seqRows } = await q('SELECT seq FROM respondents WHERE id = $1', [s.id]);
    const idR = `R-${String(seqRows[0].seq).padStart(5, '0')}`;

    const data = sheetRows(wb, 'Data_Responden');
    expect(data[0]).toEqual([
      'ID_Responden',
      'Nama',
      'Tanggal_Lahir',
      'Usia',
      'Jenis_Kelamin',
      'Pendapatan_Per_Bulan',
      'PayLater',
      'Status',
      'Waktu_Mulai',
      'Waktu_Selesai_Survei',
      'Waktu_Selesai',
      'Durasi_Menit',
      'Durasi_Survei_Menit',
      'Durasi_Belanja_Menit',
      'Lulus_Attention_Check',
      'Flag_Duplikat',
    ]);
    expect(data).toHaveLength(2); // header + 1 responden COMPLETED
    expect(data[1].slice(0, 8)).toEqual([
      idR,
      "'=SUM(A1)",
      '2000-01-01',
      26,
      'Laki-laki',
      'Rp3 juta - Rp4,9 juta',
      'Ya, tetapi hanya sesekali menggunakannya.',
      'COMPLETED',
    ]);
    expect(data[1][10]).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    expect(data[1][15]).toBe('Tidak');

    const jawaban = sheetRows(wb, 'Jawaban_Survei');
    expect(jawaban[0]).toEqual(['ID_Responden', ...s.questions.map((x) => `Soal_${x.code}`)]);
    expect(jawaban[1]).toEqual([idR, 1, 2]);

    const [, trx] = sheetRows(wb, 'Transaksi_Belanja');
    const harga = s.products[0].hargaEfektif;
    expect(trx.slice(0, 7)).toEqual([
      idR,
      s.saldoAwal,
      harga * 2,
      0, // Total_Ongkir: produk uji gratis ongkir
      0,
      2,
      `${s.products[0].nama} x 2`,
    ]);
    expect(trx[9]).toBe(1); // satu notifikasi saldo kurang

    const [detailHead, item] = sheetRows(wb, 'Detail_Item_Belanja');
    expect(detailHead).toHaveLength(12);
    expect(item[1]).toBe(s.products[0].kode);
    expect(item[7]).toBe(harga); // harga beku, bukan 999999

    const katalog = sheetRows(wb, 'Katalog_Ditampilkan').slice(1);
    expect(katalog).toHaveLength(14);
    const first = katalog.find((r) => r[2] === s.products[0].kode);
    expect([first[8], first[9]]).toEqual(['Ya', 'Ya']);
    const other = katalog.find((r) => r[2] === s.products[2].kode);
    expect([other[8], other[9]]).toEqual(['Tidak', 'Tidak']);

    const log = sheetRows(wb, 'Log_Perilaku').slice(1);
    const view = log.find((r) => r[2] === 'PRODUCT_VIEW_OPEN');
    expect(view[3]).toBe(s.products[0].kode);
    expect(log.map((r) => r[2])).toEqual(
      expect.arrayContaining(['CART_ADD', 'INSUFFICIENT_BALANCE', 'CHECKOUT_SUCCESS']),
    );
    expect(log.every((r) => r[0] === idR)).toBe(true);

    expect(sheetRows(wb, 'Kamus_Soal')[0]).toHaveLength(24);
    const produk = sheetRows(wb, 'Kamus_Produk');
    expect(produk.find((r) => r[0] === s.products[0].kode)[5]).toBe(999999);

    const { rows: audit } = await q(
      "SELECT detail FROM audit_logs WHERE action = 'ADMIN_EXPORT' ORDER BY id DESC LIMIT 1",
    );
    expect(audit[0].detail).toEqual({
      scope: 'data',
      format: 'xlsx',
      sheet: null,
      filters: { status: 'COMPLETED', excludeFlagged: false },
    });
  });

  it('tanpa filter memuat semua status kecuali pratinjau', async () => {
    await shopper({ status: 'SURVEYING' });
    await shopper({ status: 'REGISTERED' });
    const preview = await shopper();
    await q('UPDATE respondents SET is_preview = true WHERE id = $1', [preview.id]);
    const wb = await readWorkbook((await exportReq('')).body);
    expect(
      sheetRows(wb, 'Data_Responden')
        .slice(1)
        .map((r) => r[7])
        .sort(),
    ).toEqual(['REGISTERED', 'SURVEYING']);
  });

  it('400 untuk parameter tidak valid; 429 setelah 5 ekspor per menit', async () => {
    for (const query of [
      'scope=all',
      'status=x',
      'format=csv',
      'sheet=Kamus_Soal',
      'format=csv&sheet=Salah',
    ]) {
      const res = await api().get(`/api/admin/export?${query}`).set('Cookie', ctx.admin.cookie);
      expect(res.status, query).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
    resetLimits();
    for (let i = 0; i < 5; i += 1)
      expect((await exportReq('format=csv&sheet=Kamus_Soal')).status).toBe(200);
    const limited = await api().get('/api/admin/export').set('Cookie', ctx.admin.cookie);
    expect(limited.status).toBe(429);
    expect(limited.body.error.message).toBe(
      'Batas eksport (5/menit) tercapai. Coba lagi sebentar lagi.',
    );
  });
});

describe('GET /api/admin/export (csv)', () => {
  it('Log_Perilaku lengkap melewati beberapa batch (cursor presisi mikrodetik)', async () => {
    const s = await shopper();
    await q(
      `INSERT INTO behavior_events (respondent_id, type, client_ts, server_ts)
       SELECT $1, 'CATEGORY_FILTER', now(), now() + (g * interval '1 microsecond')
         FROM generate_series(1, 2500) AS g`,
      [s.id],
    );
    const res = await exportReq('format=csv&sheet=Log_Perilaku');
    expect(res.status).toBe(200);
    const lines = res.body.toString('utf8').trim().split('\r\n');
    expect(lines).toHaveLength(2501);
  });

  it('satu sheet, BOM UTF-8, kutip RFC 4180, aman formula', async () => {
    await completedShopper({ nama: '+Budi, "Santoso"' });
    const res = await exportReq('status=COMPLETED&format=csv&sheet=Data_Responden');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('text/csv; charset=utf-8');
    expect(res.headers['content-disposition']).toMatch(
      /filename="Data_Responden - Selesai \(\d{2}-\d{2}-\d{4} \d{2}\.\d{2}\)\.csv"$/,
    );
    const text = res.body.toString('utf8');
    expect(text.charCodeAt(0)).toBe(0xfeff);
    const lines = text.slice(1).split('\r\n');
    expect(lines[0]).toBe(
      'ID_Responden,Nama,Tanggal_Lahir,Usia,Jenis_Kelamin,Pendapatan_Per_Bulan,PayLater,Status,Waktu_Mulai,Waktu_Selesai_Survei,Waktu_Selesai,Durasi_Menit,Durasi_Survei_Menit,Durasi_Belanja_Menit,Lulus_Attention_Check,Flag_Duplikat',
    );
    expect(lines[1]).toContain(
      `,"'+Budi, ""Santoso""",2000-01-01,26,Laki-laki,"Rp3 juta - Rp4,9 juta","Ya, tetapi hanya sesekali menggunakannya.",COMPLETED,`,
    );
    expect(lines).toHaveLength(3); // header, 1 baris, baris kosong setelah CRLF terakhir
  });
});
