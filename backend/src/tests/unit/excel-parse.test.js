import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';

import { cellToString, missingHeaders, parseImportFile } from '../../lib/excel/parse.js';

const OPTS = { maxBytes: 5 * 1024 * 1024, maxRows: 3 };

async function workbook(build) {
  const wb = new ExcelJS.Workbook();
  build(wb.addWorksheet('S'));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

describe('parseImportFile', () => {
  it('header = baris pertama tidak kosong, dinormalisasi; baris kosong dilewati', async () => {
    const buf = await workbook((ws) => {
      ws.addRow([]);
      ws.addRow(['Kode Produk', ' NAMA ']);
      ws.addRow(['A1', 'Satu']);
      ws.addRow([]);
      ws.addRow(['A2', '']);
    });
    const res = await parseImportFile(buf, 'x.XLSX', OPTS);
    expect(res.ok).toBe(true);
    expect(res.headers).toEqual(['kode_produk', 'nama']);
    expect(res.rows).toEqual([
      { kode_produk: 'A1', nama: 'Satu', __rowNumber: '3' },
      { kode_produk: 'A2', nama: '', __rowNumber: '5' },
    ]);
  });

  it('formula dibaca sebagai hasil, bukan dieksekusi', async () => {
    const buf = await workbook((ws) => {
      ws.addRow(['nilai']);
      ws.addRow([{ formula: 'HYPERLINK("http://x")', result: 'teks' }]);
    });
    const res = await parseImportFile(buf, 'x.xlsx', OPTS);
    expect(res.rows[0].nilai).toBe('teks');
  });

  it('menolak terlalu banyak baris dan sheet tanpa header', async () => {
    const many = await workbook((ws) => {
      ws.addRow(['a']);
      for (let i = 0; i < 4; i += 1) ws.addRow([i + 1]);
    });
    expect(await parseImportFile(many, 'x.xlsx', OPTS)).toEqual({
      ok: false,
      message: 'Jumlah baris data (4) melebihi batas 3 baris.',
    });
    const empty = await workbook(() => {});
    expect((await parseImportFile(empty, 'x.xlsx', OPTS)).message).toBe(
      'Header kolom tidak ditemukan pada sheet pertama.',
    );
  });
});

describe('cellToString & missingHeaders', () => {
  it('mengubah berbagai jenis sel', () => {
    expect(cellToString(null)).toBe('');
    expect(cellToString(15000)).toBe('15000');
    expect(cellToString(true)).toBe('true');
    expect(cellToString({ richText: [{ text: 'a' }, { text: 'b ' }] })).toBe('ab');
    expect(cellToString({ text: ' link ', hyperlink: 'https://x' })).toBe('link');
  });

  it('daftar kolom wajib yang hilang', () => {
    expect(missingHeaders(['a', 'b'], ['a', 'c', 'd'])).toEqual(['c', 'd']);
  });
});

describe('parseImportFile: CSV', () => {
  it('nilai dibaca sebagai teks apa adanya (nol di depan tidak hilang)', async () => {
    const csv = Buffer.from('kode_produk,nama\n001,Kaos\n1e3,Topi\n');
    const res = await parseImportFile(csv, 'x.csv', OPTS);
    expect(res.rows.map((r) => r.kode_produk)).toEqual(['001', '1e3']);
  });

  it('pemisah titik koma (Excel lokal Indonesia) dikenali dari baris header', async () => {
    const csv = Buffer.from('kode_produk;nama\nA1;Kaos, polos\n');
    const res = await parseImportFile(csv, 'x.csv', OPTS);
    expect(res.headers).toEqual(['kode_produk', 'nama']);
    expect(res.rows[0]).toMatchObject({ kode_produk: 'A1', nama: 'Kaos, polos' });
  });
});
