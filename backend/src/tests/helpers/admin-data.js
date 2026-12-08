import ExcelJS from 'exceljs';
import { afterAll, afterEach, beforeAll, beforeEach, expect } from 'vitest';

import { ensureAdmin, resetLimits } from './app.js';
import { clearRespondents, q } from './db.js';
import { restoreShopFixtures, setShopSettings, shopper, useShopFixtures } from './shop.js';

const QUESTION_CODES = "('EXQ1', 'EXQ2')";

/**
 * Hook bersama tes data responden admin (daftar, detail, ekspor, purge): produk SHP*, dua
 * soal EXQ*, admin tes. Harga produk dipulihkan setiap tes agar perubahan tidak bocor.
 * Mengembalikan konteks `{ admin }` yang terisi di `beforeAll`.
 */
export function useAdminDataFixtures() {
  const ctx = { admin: null };
  let prices = [];
  beforeAll(async () => {
    await useShopFixtures();
    ctx.admin = await ensureAdmin();
    prices = (await q("SELECT id, harga_normal, harga_diskon FROM products WHERE kode LIKE 'SHP%'"))
      .rows;
    await q(`DELETE FROM questions WHERE code IN ${QUESTION_CODES}`);
    await q(
      `INSERT INTO questions (code, text, sort_order) VALUES
         ('EXQ1', 'Soal ekspor satu', 9001), ('EXQ2', 'Soal ekspor dua', 9002)`,
    );
  });
  beforeEach(async () => {
    resetLimits();
    await clearRespondents();
    await setShopSettings({ catalogSize: 10, dominantRatio: 70, maxQtyPerProduct: 5 });
  });
  afterEach(async () => {
    for (const p of prices) {
      await q('UPDATE products SET harga_normal = $2, harga_diskon = $3 WHERE id = $1', [
        p.id,
        p.harga_normal,
        p.harga_diskon,
      ]);
    }
  });
  afterAll(async () => {
    await restoreShopFixtures(); // menghapus responden → jawaban ikut terhapus
    await q(`DELETE FROM questions WHERE code IN ${QUESTION_CODES}`);
  });
  return ctx;
}

/**
 * Satu responden selesai lewat API asli (katalog → event → keranjang → saldo kurang →
 * checkout), nama berbahaya untuk uji formula injection, plus dua jawaban Likert (1 dan 2).
 */
export async function completedShopper({ nama = '=SUM(A1)', gender = 'LAKI_LAKI' } = {}) {
  const s = await shopper({ gender, saldoAwal: 100000 });
  await q('UPDATE respondents SET nama = $2 WHERE id = $1', [s.id, nama]);
  const { rows: questions } = await q(
    `SELECT id, code, text FROM questions WHERE code IN ${QUESTION_CODES} ORDER BY sort_order`,
  );
  for (const [i, question] of questions.entries()) {
    await q(
      `INSERT INTO answers (respondent_id, question_id, value, question_text_snap)
       VALUES ($1, $2, $3, $4)`,
      [s.id, question.id, i + 1, question.text],
    );
  }
  const products = (await s.get('/api/shop/catalog')).body.products;
  await s.post('/api/events', {
    events: [
      { type: 'PRODUCT_VIEW_OPEN', productId: products[0].id, clientTs: new Date().toISOString() },
    ],
  });
  await s.put(`/api/shop/cart/items/${products[0].id}`, { qty: 2 });
  // Saldo = isi keranjang: tambahan apa pun ditolak INSUFFICIENT_BALANCE (dicatat sebagai event).
  const saldoAwal = products[0].hargaEfektif * 2;
  await q('UPDATE respondents SET saldo_awal = $2 WHERE id = $1', [s.id, saldoAwal]);
  const rejected = await s.put(`/api/shop/cart/items/${products[1].id}`, { qty: 1 });
  expect(rejected.body.error.code).toBe('INSUFFICIENT_BALANCE');
  expect((await s.post('/api/shop/checkout')).status).toBe(200);
  return { ...s, products, questions, saldoAwal };
}

export async function readWorkbook(buffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  return wb;
}

/** Baris sheet sebagai array nilai (indeks 0 = kolom A). */
export function sheetRows(wb, name) {
  const rows = [];
  wb.getWorksheet(name).eachRow({ includeEmpty: false }, (row) => rows.push(row.values.slice(1)));
  return rows;
}
