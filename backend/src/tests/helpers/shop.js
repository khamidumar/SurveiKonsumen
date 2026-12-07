import { hashSessionToken } from '../../lib/respondent-session.js';
import { api, ORIGIN } from './app.js';
import { insertRespondent, q } from './db.js';

const SHOP_PRODUCTS = [
  ['SHPPA1', 'GPA', 'Fashion', 'PRIA', 30000, 25000, 'DISKON_BESAR'],
  ['SHPPA2', 'GPA', 'Fashion', 'PRIA', 20000, null, 'HARGA_MURAH'],
  ['SHPPB1', 'GPB', 'Elektronik', 'PRIA', 15000, null, 'RATING_TINGGI_HARGA_NORMAL'],
  ['SHPPB2', 'GPB', 'Elektronik', 'PRIA', 12000, 10000, 'TERLARIS'],
  ['SHPPC1', 'GPC', 'Aksesoris', 'PRIA', 8000, null, 'HARGA_NORMAL'],
  ['SHPPC2', 'GPC', 'Aksesoris', 'PRIA', 9000, null, 'HARGA_NORMAL'],
  ['SHPPD1', 'GPD', 'Fashion', 'PRIA', 11000, null, 'HARGA_NORMAL'],
  ['SHPPD2', 'GPD', 'Fashion', 'PRIA', 7000, null, 'HARGA_NORMAL'],
  ['SHPWA1', 'GWA', 'Fashion', 'WANITA', 30000, 20000, 'DISKON_BESAR'],
  ['SHPWA2', 'GWA', 'Fashion', 'WANITA', 20000, null, 'HARGA_MURAH'],
  ['SHPWB1', 'GWB', 'Elektronik', 'WANITA', 15000, null, 'RATING_TINGGI_HARGA_NORMAL'],
  ['SHPWB2', 'GWB', 'Elektronik', 'WANITA', 12000, 10000, 'TERLARIS'],
  ['SHPU1', 'GU', 'Aksesoris', 'UNISEX', 5000, null, 'HARGA_NORMAL'],
  ['SHPU2', 'GU', 'Aksesoris', 'UNISEX', 6000, null, 'HARGA_NORMAL'],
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
  for (const [kode, grup, kategori, tag, normal, diskon, kriteria] of SHOP_PRODUCTS) {
    await q(
      `INSERT INTO products (kode, grup, nama, kategori, gender_tag, harga_normal, harga_diskon,
         rating, jumlah_terjual, kriteria)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 4.5, 10, $8)`,
      [kode, grup, `Produk ${kode}`, kategori, tag, normal, diskon, kriteria],
    );
  }
}

export async function restoreShopFixtures() {
  await q('DELETE FROM respondents');
  await q("DELETE FROM products WHERE kode LIKE 'SHP%'");
  if (hiddenIds.length > 0) {
    await q('UPDATE products SET is_active = true WHERE id = ANY($1::uuid[])', [hiddenIds]);
  }
  await setShopSettings({ catalogSize: 20, dominantRatio: 70, maxQtyPerProduct: 5 });
}

export async function setShopSettings({
  catalogSize,
  dominantRatio,
  maxQtyPerProduct,
  randomize = true,
}) {
  await q(
    `UPDATE settings SET catalog_size = $1, dominant_ratio = $2, max_qty_per_product = $3,
            randomize_catalog_order = $4 WHERE id = 1`,
    [catalogSize, dominantRatio, maxQtyPerProduct, randomize],
  );
}

/** Responden dengan sesi `rid` siap pakai. */
export async function shopper({
  status = 'SHOPPING',
  gender = 'LAKI_LAKI',
  saldoAwal = 100000,
} = {}) {
  const token = `tok-${Math.random().toString(36).slice(2)}-${Date.now()}`;
  const { id } = await insertRespondent({
    token_hash: hashSessionToken(token),
    status,
    gender,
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
