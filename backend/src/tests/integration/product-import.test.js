import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { createImportToken, resetImportTokenStoreForTest } from '../../lib/excel/import-token.js';
import { api, ensureAdmin, ORIGIN, resetLimits } from '../helpers/app.js';
import { q } from '../helpers/db.js';
import {
  deleteProductsByPrefix,
  findProductByKode,
  insertProduct,
  productRow,
  productXlsx,
} from '../helpers/products.js';

let admin;

function preview(buffer, filename = 'produk.xlsx') {
  return api()
    .post('/api/admin/products/import/preview')
    .set('Cookie', admin.cookie)
    .set('Origin', ORIGIN())
    .attach('file', buffer, filename);
}

function commit(importToken, mode = 'validOnly') {
  return api()
    .post('/api/admin/products/import/commit')
    .set('Cookie', admin.cookie)
    .set('Origin', ORIGIN())
    .send({ importToken, mode });
}

async function countImp() {
  const { rows } = await q("SELECT count(*)::int AS n FROM products WHERE kode LIKE 'IMP%'");
  return rows[0].n;
}

async function importRows(rows) {
  const prev = await preview(await productXlsx(rows));
  await commit(prev.body.importToken);
  return prev.body;
}

beforeAll(async () => {
  admin = await ensureAdmin('admin-import@survei.test');
});
beforeEach(async () => {
  resetLimits();
  resetImportTokenStoreForTest();
  await deleteProductsByPrefix('IMP');
});
afterAll(() => deleteProductsByPrefix('IMP'));

describe('Impor produk', () => {
  it('template berisi sheet Produk & Petunjuk', async () => {
    const res = await api()
      .get('/api/admin/products/import/template')
      .set('Cookie', admin.cookie)
      .buffer(true)
      .parse((r, cb) => {
        const chunks = [];
        r.on('data', (c) => chunks.push(c));
        r.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('spreadsheetml');
    expect(res.headers['content-disposition']).toContain('template-produk.xlsx');
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(res.body);
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Produk', 'Petunjuk']);
    expect(wb.getWorksheet('Produk').getRow(1).values).toContain('ongkir');
  });

  it('kolom ongkir: diisi, dikosongkan (= 0), atau tidak ada sama sekali (= 0)', async () => {
    await importRows([
      productRow('IMPONG1', { ongkir: 12000 }),
      productRow('IMPONG2', { ongkir: '' }),
    ]);
    expect((await findProductByKode('IMPONG1')).ongkir).toBe(12000);
    expect((await findProductByKode('IMPONG2')).ongkir).toBe(0);

    const legacy = productRow('IMPONG3');
    const headers = Object.keys(legacy).filter((h) => h !== 'ongkir');
    const prev = await preview(await productXlsx([legacy], headers));
    expect(prev.body.summary.errorCount).toBe(0);
    await commit(prev.body.importToken);
    expect((await findProductByKode('IMPONG3')).ongkir).toBe(0);

    const bad = await preview(await productXlsx([productRow('IMPONG4', { ongkir: -5 })]));
    expect(bad.body.summary.errorCount).toBe(1);
  });

  it('30 baris dengan 3 error: nomor baris benar, tidak menyimpan sebelum commit', async () => {
    const rows = Array.from({ length: 30 }, (_, i) =>
      productRow(`IMP${String(i + 1).padStart(3, '0')}`),
    );
    rows[4].harga_diskon = 200000;
    rows[11].tipe_kriteria = 'ALIEN';
    rows[24].rating = 9;

    const prev = await preview(await productXlsx(rows));
    expect(prev.status).toBe(200);
    expect(prev.body.summary).toEqual({
      totalRows: 30,
      validCount: 27,
      errorCount: 3,
      newCount: 27,
      updateCount: 0,
    });
    expect(prev.body.rowErrors.map((e) => e.rowNumber)).toEqual([6, 13, 26]);
    expect(prev.body.sampleValid).toHaveLength(10);
    expect(await countImp()).toBe(0);

    const all = await commit(prev.body.importToken, 'all');
    expect(all.status).toBe(400);
    expect(all.body.error.code).toBe('HAS_ERRORS');

    const res = await commit(prev.body.importToken);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, importedCount: 27, updatedCount: 0 });
    expect(await countImp()).toBe(27);

    const { rows: audit } = await q(
      "SELECT detail FROM audit_logs WHERE action = 'ADMIN_IMPORT_PRODUCTS' ORDER BY id DESC LIMIT 1",
    );
    expect(audit[0].detail).toEqual({
      totalRows: 30,
      importedCount: 27,
      updatedCount: 0,
      mode: 'validOnly',
    });

    const again = await commit(prev.body.importToken);
    expect(again.status).toBe(400);
    expect(again.body.error.code).toBe('INVALID_TOKEN');
  });

  it('upsert berdasarkan kode_produk: ubah grup/nama tidak menggandakan', async () => {
    const row = productRow('IMPGRP1', { grup: 'GRUP-A' });
    await importRows([row]);
    const second = await preview(
      await productXlsx([
        { ...row, grup: 'GRUP-B', nama: 'Produk Grup Diubah', jumlah_terjual: 99 },
      ]),
    );
    expect(second.body.summary).toMatchObject({ updateCount: 1, newCount: 0 });
    const res = await commit(second.body.importToken);
    expect(res.body).toMatchObject({ importedCount: 0, updatedCount: 1 });

    const { rows } = await q("SELECT * FROM products WHERE kode = 'IMPGRP1'");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      grup: 'GRUP-B',
      nama: 'Produk Grup Diubah',
      jumlah_terjual: 99,
    });
  });

  it('produk terhapus diaktifkan kembali saat diimpor', async () => {
    await insertProduct('IMPDEL', { deleted_at: new Date(), is_active: false });
    await importRows([productRow('IMPDEL')]);
    const p = await findProductByKode('IMPDEL');
    expect(p.deleted_at).toBeNull();
    expect(p.is_active).toBe(true);
  });

  it('foto_url eksternal: peringatan, dan tidak menimpa foto upload', async () => {
    const url = 'https://drive.google.com/file/d/abc/view';
    const prev = await preview(await productXlsx([productRow('IMPFOTO1', { foto_url: url })]));
    expect(prev.body.warnings.join(' ')).toMatch(/Google Drive/);
    expect(prev.body.warnings.join(' ')).toMatch(/gambar langsung/);
    expect(prev.body.fotoUrlWarnings).toHaveLength(1);
    expect(prev.body.sampleValid[0].warningFotoUrl).toMatch(/belum punya foto upload/);
    await commit(prev.body.importToken);
    expect((await findProductByKode('IMPFOTO1')).foto_url).toBe(url);

    const uploaded = '/uploads/0123456789abcdef.jpg';
    await insertProduct('IMPFOTO2', { foto_url: uploaded });
    const prev2 = await preview(await productXlsx([productRow('IMPFOTO2', { foto_url: url })]));
    expect(prev2.body.fotoUrlWarnings).toHaveLength(0);
    expect(prev2.body.sampleValid[0]).toMatchObject({ hasPhotoUpload: true, warningFotoUrl: null });
    await commit(prev2.body.importToken);
    expect((await findProductByKode('IMPFOTO2')).foto_url).toBe(uploaded);
  });

  it('kode duplikat di file ditandai error', async () => {
    const prev = await preview(await productXlsx([productRow('IMPD1'), productRow('IMPD1')]));
    expect(prev.body.summary).toMatchObject({ validCount: 1, errorCount: 1 });
    expect(prev.body.rowErrors[0]).toEqual({
      rowNumber: 3,
      kode: 'IMPD1',
      messages: ['Duplikat kode_produk "IMPD1" di dalam file.'],
    });
  });

  it('header wajib hilang -> INVALID_HEADERS', async () => {
    const buf = await productXlsx([{ kode_produk: 'IMPX', nama: 'X' }], ['kode_produk', 'nama']);
    const res = await preview(buf);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_HEADERS');
    expect(res.body.error.message).toContain('Kolom wajib tidak ditemukan pada file: grup');
  });

  it('format/ukuran file salah -> PARSE_ERROR; tanpa file -> VALIDATION_ERROR', async () => {
    const txt = await preview(Buffer.from('a,b'), 'data.txt');
    expect(txt.status).toBe(400);
    expect(txt.body.error).toMatchObject({ code: 'PARSE_ERROR' });
    expect(txt.body.error.message).toMatch(/Format file tidak didukung/);

    const broken = await preview(Buffer.from('bukan xlsx'), 'data.xlsx');
    expect(broken.body.error.message).toBe(
      'File tidak bisa dibaca. Pastikan format .xlsx/.csv valid.',
    );

    const big = await preview(Buffer.alloc(5 * 1024 * 1024 + 10), 'besar.xlsx');
    expect(big.status).toBe(400);
    expect(big.body.error).toEqual({
      code: 'PARSE_ERROR',
      message: 'Ukuran file melebihi batas 5 MB.',
    });

    const none = await api()
      .post('/api/admin/products/import/preview')
      .set('Cookie', admin.cookie)
      .set('Origin', ORIGIN())
      .field('x', 'y');
    expect(none.status).toBe(400);
    expect(none.body.error.message).toBe('File Excel/CSV wajib diunggah (field: file).');
  });

  it('CSV didukung; kolom tag_gender lama diabaikan dengan peringatan', async () => {
    const csv = [
      'kode_produk,grup,nama,kategori,tag_gender,harga_normal,rating,jumlah_terjual,tipe_kriteria',
      'IMPCSV1,G,Produk CSV,K,wanita,25000,4.2,3,terlaris',
    ].join('\n');
    const prev = await preview(Buffer.from(csv), 'produk.csv');
    expect(prev.status).toBe(200);
    expect(prev.body.summary).toMatchObject({ validCount: 1, errorCount: 0 });
    expect(prev.body.sampleValid[0]).toMatchObject({ kode: 'IMPCSV1', kriteria: 'TERLARIS' });
    expect(prev.body.sampleValid[0]).not.toHaveProperty('genderTag');
    expect(prev.body.warnings).toContain('Kolom tag_gender sudah tidak dipakai dan diabaikan.');
  });

  it('lebih dari 2.000 baris ditolak', async () => {
    const rows = Array.from({ length: 2001 }, (_, i) => productRow(`IMPB${i}`));
    const res = await preview(await productXlsx(rows));
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Jumlah baris data (2001) melebihi batas 2000 baris.');
  });

  it('token milik admin lain atau jenis lain ditolak', async () => {
    const other = await ensureAdmin('admin-import-lain@survei.test');
    const token = createImportToken('products', other.id, {
      validRows: [],
      totalRows: 0,
      errorCount: 0,
    });
    expect((await commit(token.token)).body.error.code).toBe('INVALID_TOKEN');
    const qToken = createImportToken('questions', admin.id, {
      items: [],
      totalRows: 0,
      errorCount: 0,
    });
    expect((await commit(qToken.token)).body.error.code).toBe('INVALID_TOKEN');
    const empty = createImportToken('products', admin.id, {
      validRows: [],
      totalRows: 0,
      errorCount: 0,
    });
    expect((await commit(empty.token)).body.error.code).toBe('NO_VALID_ROWS');
  });

  it('commit gagal di DB -> rollback total, pesan DB tidak bocor', async () => {
    const base = productRow('x');
    const good = { rowNumber: 2, ...rowData('IMPERR1', base) };
    const bad = { rowNumber: 3, ...rowData('IMPERR2', base), kriteria: 'TIDAK_ADA_ENUM' };
    const token = createImportToken('products', admin.id, {
      validRows: [good, bad],
      totalRows: 2,
      errorCount: 0,
    });
    const res = await commit(token.token);
    expect(res.status).toBe(500);
    expect(res.body.error).toEqual({
      code: 'TRANSACTION_FAILED',
      message: 'Gagal menyimpan data impor ke database.',
    });
    expect(await countImp()).toBe(0);
  });

  it('body commit tidak valid -> VALIDATION_ERROR', async () => {
    const res = await api()
      .post('/api/admin/products/import/commit')
      .set('Cookie', admin.cookie)
      .set('Origin', ORIGIN())
      .send({ importToken: 'x', mode: 'semua' });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Data commit tidak valid.');
  });

  it('tanpa Origin -> CSRF_BLOCKED', async () => {
    const res = await api()
      .post('/api/admin/products/import/commit')
      .set('Cookie', admin.cookie)
      .send({ importToken: 'x' });
    expect(res.status).toBe(403);
  });
});

function rowData(kode, base) {
  return {
    kode,
    grup: base.grup,
    nama: base.nama,
    kategori: base.kategori,
    hargaNormal: 1000,
    hargaDiskon: null,
    rating: 4,
    jumlahTerjual: 0,
    kriteria: 'HARGA_NORMAL',
    fotoUrl: null,
    deskripsi: null,
    isActive: true,
  };
}

describe('Impor produk: kolom opsional tidak ada di file', () => {
  const required = [
    'kode_produk',
    'grup',
    'nama',
    'kategori',
    'harga_normal',
    'rating',
    'jumlah_terjual',
    'tipe_kriteria',
  ];

  it('nilai lama ongkir, deskripsi, harga_diskon, dan aktif dipertahankan', async () => {
    await insertProduct('IMPKEEP', {
      harga_diskon: 80000,
      harga_normal: 100000,
      ongkir: 9000,
      deskripsi: 'Bahan katun',
      is_active: false,
    });
    const prev = await preview(await productXlsx([productRow('IMPKEEP')], required));
    expect((await commit(prev.body.importToken)).status).toBe(200);
    expect(await findProductByKode('IMPKEEP')).toMatchObject({
      nama: 'Produk IMPKEEP',
      harga_diskon: 80000,
      ongkir: 9000,
      deskripsi: 'Bahan katun',
      is_active: false,
    });
  });

  it('produk terhapus yang diimpor ulang tanpa kolom aktif kembali aktif', async () => {
    await insertProduct('IMPBACK', { is_active: false, deleted_at: new Date() });
    const prev = await preview(await productXlsx([productRow('IMPBACK')], required));
    expect((await commit(prev.body.importToken)).status).toBe(200);
    expect(await findProductByKode('IMPBACK')).toMatchObject({
      is_active: true,
      deleted_at: null,
    });
  });

  it('harga_normal baru <= diskon tersimpan: error per baris di pratinjau', async () => {
    await insertProduct('IMPDISK', { harga_diskon: 150000, harga_normal: 200000 });
    const prev = await preview(await productXlsx([productRow('IMPDISK')], required));
    expect(prev.body.summary).toMatchObject({ validCount: 0, errorCount: 1 });
    expect(prev.body.rowErrors[0]).toMatchObject({ rowNumber: 2, kode: 'IMPDISK' });
    expect(prev.body.rowErrors[0].messages[0]).toContain('harga_diskon');
  });
});
