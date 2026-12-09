import { hashSessionToken } from '../../lib/respondent-session.js';
import { api, ORIGIN } from './app.js';
import { insertRespondent, q } from './db.js';

const SHOP_PRODUCTS = [
  ['SHPPA1', 'GPA', 'Fashion', 30000, 25000, 'DISKON_BESAR'],
  ['SHPPA2', 'GPA', 'Fashion', 20000, null, 'HARGA_MURAH'],
  ['SHPPB1', 'GPB', 'Elektronik', 15000, null, 'RATING_TINGGI_HARGA_NORMAL'],
  ['SHPPB2', 'GPB', 'Elektronik', 12000, 10000, 'TERLARIS'],
  ['SHPPC1', 'GPC', 'Aksesoris', 8000, null, 'HARGA_NORMAL'],
  ['SHPPC2', 'GPC', 'Aksesoris', 9000, null, 'HARGA_NORMAL'],
  ['SHPPD1', 'GPD', 'Fashion', 11000, null, 'HARGA_NORMAL'],
  ['SHPPD2', 'GPD', 'Fashion', 7000, null, 'HARGA_NORMAL'],
  ['SHPWA1', 'GWA', 'Fashion', 30000, 20000, 'DISKON_BESAR'],
  ['SHPWA2', 'GWA', 'Fashion', 20000, null, 'HARGA_MURAH'],
  ['SHPWB1', 'GWB', 'Elektronik', 15000, null, 'RATING_TINGGI_HARGA_NORMAL'],
  ['SHPWB2', 'GWB', 'Elektronik', 12000, 10000, 'TERLARIS'],
  ['SHPU1', 'GU', 'Aksesoris', 5000, null, 'HARGA_NORMAL'],
  ['SHPU2', 'GU', 'Aksesoris', 6000, null, 'HARGA_NORMAL'],
];

let hiddenIds = [];

/**
 * Katalog tes hanya berisi 14 produk SHP*: produk seed dinonaktifkan sementara dan
 * dipulihkan oleh `restoreShopFixtures`.
 */
export async function useShopFixtures() {
  await q("DELETE FROM products WHERE kode LIKE 'SHP%'");
  const { rows } = await q(
    `UPDATE products SET is_active = false
      WHERE is_active = true AND deleted_at IS NULL RETURNING id`,
  );
  hiddenIds = rows.map((r) => r.id);
  for (const [kode, grup, kategori, normal, diskon, kriteria] of SHOP_PRODUCTS) {
    await q(
      `INSERT INTO products (kode, grup, nama, kategori, harga_normal, harga_diskon,
         rating, jumlah_terjual, kriteria)
       VALUES ($1, $2, $3, $4, $5, $6, 4.5, 10, $7)`,
      [kode, grup, `Produk ${kode}`, kategori, normal, diskon, kriteria],
    );
  }
}

export async function restoreShopFixtures() {
  await q('DELETE FROM respondents');
  await q("DELETE FROM products WHERE kode LIKE 'SHP%'");
  if (hiddenIds.length > 0) {
    await q('UPDATE products SET is_active = true WHERE id = ANY($1::uuid[])', [hiddenIds]);
  }
  await setShopSettings({ maxQtyPerProduct: 5 });
}

/**
 * Produk aktif yang dibuat setelah katalog responden dibekukan: satu-satunya cara sebuah
 * produk aktif berada di luar katalog (katalog = semua produk aktif). Panggil `remove()`
 * di akhir tes agar responden berikutnya tetap melihat 14 produk SHP*.
 */
export async function insertLateProduct(kode = 'SHPLATE') {
  const { rows } = await q(
    `INSERT INTO products (kode, grup, nama, kategori, harga_normal, rating, jumlah_terjual, kriteria)
     VALUES ($1, 'GLATE', 'Produk Susulan', 'Aksesoris', 5000, 4.5, 1, 'HARGA_NORMAL') RETURNING id`,
    [kode],
  );
  return { id: rows[0].id, remove: () => q('DELETE FROM products WHERE kode = $1', [kode]) };
}

export async function setShopSettings({ maxQtyPerProduct, randomize = true }) {
  await q(
    'UPDATE settings SET max_qty_per_product = $1, randomize_catalog_order = $2 WHERE id = 1',
    [maxQtyPerProduct, randomize],
  );
}

/** Responden dengan sesi `rid` siap pakai. */
export async function shopper({
  status = 'SHOPPING',
  saldoAwal = 100000,
  gender = 'LAKI_LAKI',
  pendapatan = '3_5JT',
  paylater = 'SESEKALI',
} = {}) {
  const token = `tok-${Math.random().toString(36).slice(2)}-${Date.now()}`;
  const { id } = await insertRespondent({
    token_hash: hashSessionToken(token),
    status,
    gender,
    pendapatan,
    paylater,
    saldo_awal: ['SHOPPING', 'COMPLETED'].includes(status) ? saldoAwal : null,
  });
  const cookie = `rid=${token}`;
  return {
    id,
    cookie,
    get: (path) => api().get(path).set('Cookie', cookie),
    put: (path, body) => api().put(path).set('Cookie', cookie).set('Origin', ORIGIN()).send(body),
    post: (path, body) => api().post(path).set('Cookie', cookie).set('Origin', ORIGIN()).send(body),
  };
}
