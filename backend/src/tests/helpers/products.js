import ExcelJS from 'exceljs';
import sharp from 'sharp';

import { PRODUCT_IMPORT_HEADERS } from '@survei/shared/validators/product-import.js';
import { QUESTION_IMPORT_HEADERS } from '@survei/shared/validators/question-import.js';

import { q } from './db.js';

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export async function xlsxBuffer(rows, headers, sheet = 'Data') {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheet);
  ws.columns = headers.map((h) => ({ header: h, key: h }));
  for (const r of rows) ws.addRow(r);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export const productXlsx = (rows, headers = PRODUCT_IMPORT_HEADERS) => xlsxBuffer(rows, headers);
export const questionXlsx = (rows) => xlsxBuffer(rows, QUESTION_IMPORT_HEADERS);

export function productRow(kode, extra = {}) {
  return {
    kode_produk: kode,
    grup: 'G1',
    nama: `Produk ${kode}`,
    kategori: 'Fashion',
    tag_gender: 'UNISEX',
    harga_normal: 100000,
    harga_diskon: '',
    rating: 4.5,
    jumlah_terjual: 10,
    tipe_kriteria: 'HARGA_NORMAL',
    foto_url: '',
    deskripsi: '',
    aktif: 'ya',
    ...extra,
  };
}

/** Fixture produk langsung ke DB; hasil `{ id }`. */
export async function insertProduct(kode, extra = {}) {
  const p = {
    grup: 'G',
    nama: `Produk ${kode}`,
    kategori: 'K',
    gender_tag: 'UNISEX',
    harga_normal: 1000,
    harga_diskon: null,
    rating: 4.5,
    jumlah_terjual: 0,
    kriteria: 'HARGA_NORMAL',
    foto_url: null,
    ...extra,
  };
  const keys = ['kode', ...Object.keys(p)];
  const { rows } = await q(
    `INSERT INTO products (${keys.join(', ')})
     VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`,
    [kode, ...Object.values(p)],
  );
  return rows[0];
}

export async function deleteProductsByPrefix(prefix) {
  await q("DELETE FROM products WHERE kode LIKE $1 || '%'", [prefix]);
}

export async function findProductByKode(kode) {
  const { rows } = await q('SELECT * FROM products WHERE kode = $1', [kode]);
  return rows[0];
}

export function pngBuffer({ width = 1, height = 1 } = {}) {
  return sharp({
    create: { width, height, channels: 3, background: { r: 255, g: 0, b: 0 } },
  })
    .png()
    .toBuffer();
}
