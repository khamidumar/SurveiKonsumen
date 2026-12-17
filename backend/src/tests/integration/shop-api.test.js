import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { clearRespondents, q } from '../helpers/db.js';
import {
  insertLateProduct,
  restoreShopFixtures,
  setShopSettings,
  shopper,
  useShopFixtures,
} from '../helpers/shop.js';

const catalogOf = async (s) => (await s.get('/api/shop/catalog')).body.products;
const setQty = (s, productId, qty) => s.put(`/api/shop/cart/items/${productId}`, { qty });

async function eventsOf(respondentId) {
  const { rows } = await q(
    'SELECT type, product_id, qty, meta FROM behavior_events WHERE respondent_id = $1 ORDER BY id',
    [respondentId],
  );
  return rows;
}

beforeAll(useShopFixtures);
beforeEach(async () => {
  await clearRespondents();
  await setShopSettings({ maxQtyPerProduct: 5 });
});
afterAll(restoreShopFixtures);

describe('Katalog', () => {
  it('tidak membocorkan kriteria/isDominant; guard status', async () => {
    const s = await shopper();
    const res = await s.get('/api/shop/catalog');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toMatchObject({ saldoAwal: 100000, maxQtyPerProduct: 5 });
    expect(res.body.products).toHaveLength(14);
    for (const p of res.body.products) {
      expect(p).not.toHaveProperty('kriteria');
      expect(p).not.toHaveProperty('isDominant');
      expect(p.hargaEfektif).toBe(p.hargaDiskon ?? p.hargaNormal);
    }
    const reg = await shopper({ status: 'SURVEYING' });
    const forbidden = await reg.get('/api/shop/catalog');
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.details).toEqual({ status: 'SURVEYING', nextRoute: '/survei' });
  });

  it('dibuat sekali (juga saat paralel), lalu beku walau produk/setting berubah', async () => {
    const s = await shopper();
    const [a, b] = await Promise.all([s.get('/api/shop/catalog'), s.get('/api/shop/catalog')]);
    expect(a.body.products.map((p) => p.id)).toEqual(b.body.products.map((p) => p.id));
    const { rows } = await q(
      'SELECT count(*)::int AS n FROM product_displays WHERE respondent_id = $1',
      [s.id],
    );
    expect(rows[0].n).toBe(14);
    const { rows: started } = await q('SELECT shopping_start_at FROM respondents WHERE id = $1', [
      s.id,
    ]);
    expect(started[0].shopping_start_at).not.toBeNull();

    const first = a.body.products[0];
    await q('UPDATE products SET harga_normal = 999999, harga_diskon = NULL WHERE id = $1', [
      first.id,
    ]);
    await setShopSettings({ maxQtyPerProduct: 5, randomize: false });
    const again = await catalogOf(s);
    expect(again.map((p) => p.id)).toEqual(a.body.products.map((p) => p.id));
    expect(again[0].hargaNormal).toBe(first.hargaNormal);
    await q(
      "UPDATE products SET harga_normal = $2, harga_diskon = $3 WHERE id = $1 AND kode LIKE 'SHP%'",
      [first.id, first.hargaNormal, first.hargaDiskon],
    );
  });

  it('semua produk aktif muncul tepat sekali; himpunannya sama untuk tiap profil responden', async () => {
    const kodes = (list) => list.map((p) => p.kode).sort();
    const a = await catalogOf(await shopper({ pendapatan: 'LT_1JT', paylater: 'TIDAK_TAHU' }));
    const b = await catalogOf(await shopper({ pendapatan: 'GTE_10JT', paylater: 'AKTIF_SERING' }));
    expect(new Set(a.map((p) => p.id)).size).toBe(14);
    expect(kodes(a)).toEqual(kodes(b));
    expect(kodes(a).every((k) => k.startsWith('SHP'))).toBe(true);
    for (const p of a) expect(p).not.toHaveProperty('genderTag');
  });

  it('produk nonaktif/terhapus tidak masuk; urut kode bila acak dimatikan', async () => {
    await q("UPDATE products SET is_active = false WHERE kode = 'SHPU1'");
    await q("UPDATE products SET deleted_at = now() WHERE kode = 'SHPU2'");
    await setShopSettings({ maxQtyPerProduct: 5, randomize: false });
    try {
      const list = await catalogOf(await shopper());
      const kodes = list.map((p) => p.kode);
      expect(kodes).toHaveLength(12);
      expect(kodes).not.toContain('SHPU1');
      expect(kodes).not.toContain('SHPU2');
      expect(kodes).toEqual([...kodes].sort());
    } finally {
      await q(
        "UPDATE products SET is_active = true, deleted_at = NULL WHERE kode IN ('SHPU1','SHPU2')",
      );
    }
  });
});

describe('Keranjang', () => {
  it('harga dari snapshot server; tambah, ubah, hapus + event; qty sama tanpa event ganda', async () => {
    const s = await shopper({ saldoAwal: 500000 });
    const [p1, p2] = await catalogOf(s);

    const add = await setQty(s, p1.id, 2);
    expect(add.status).toBe(200);
    expect(add.body.items[0]).toMatchObject({
      productId: p1.id,
      hargaSatuan: p1.hargaEfektif,
      qty: 2,
      addSeq: 1,
    });
    expect(add.body).toMatchObject({ totalBelanja: p1.hargaEfektif * 2, jumlahItem: 2 });

    const withPrice = await s.put(`/api/shop/cart/items/${p1.id}`, { qty: 2, harga: 1 });
    expect(withPrice.status).toBe(400);

    await setQty(s, p1.id, 2);
    await setQty(s, p2.id, 1);
    await setQty(s, p1.id, 3);
    const removed = await setQty(s, p2.id, 0);
    expect(removed.body.items.map((i) => i.productId)).toEqual([p1.id]);
    await setQty(s, p2.id, 0);

    expect((await eventsOf(s.id)).map((e) => e.type)).toEqual([
      'CART_ADD',
      'CART_ADD',
      'CART_QTY_CHANGE',
      'CART_REMOVE',
    ]);
    const cart = await s.get('/api/shop/cart');
    expect(cart.body).toMatchObject({
      saldoAwal: 500000,
      totalBelanja: p1.hargaEfektif * 3,
      sisaSaldo: 500000 - p1.hargaEfektif * 3,
      jumlahItem: 3,
    });
  });

  it('422: produk di luar katalog, qty melebihi batas, saldo kurang (event tetap dicatat)', async () => {
    await setShopSettings({ maxQtyPerProduct: 2 });
    const s = await shopper({ saldoAwal: 1000 });
    const catalog = await catalogOf(s);
    // Produk aktif yang dibuat setelah katalog dibekukan tetap di luar katalog responden ini.
    const late = await insertLateProduct();
    let notIn;
    try {
      notIn = await setQty(s, late.id, 1);
    } finally {
      await late.remove();
    }
    expect(notIn.status).toBe(422);
    expect(notIn.body.error.code).toBe('PRODUCT_NOT_IN_CATALOG');
    expect((await setQty(s, 'bukan-uuid', 1)).body.error.code).toBe('PRODUCT_NOT_IN_CATALOG');

    const tooMany = await setQty(s, catalog[0].id, 3);
    expect(tooMany.body.error).toEqual({
      code: 'QTY_EXCEEDS_LIMIT',
      message: 'Maksimal pembelian untuk produk ini adalah 2 pcs.',
      details: { maxQtyPerProduct: 2 },
    });

    const poor = await setQty(s, catalog[0].id, 1);
    expect(poor.status).toBe(422);
    expect(poor.body.error).toMatchObject({
      code: 'INSUFFICIENT_BALANCE',
      message: 'Maaf, sisa uang dummy Anda tidak mencukupi.',
      details: { saldoAwal: 1000, totalBelanja: catalog[0].hargaEfektif },
    });
    const events = await eventsOf(s.id);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'INSUFFICIENT_BALANCE', qty: 1, meta: { prevQty: 0 } });
    expect((await s.get('/api/shop/cart')).body.items).toHaveLength(0);
  });

  it('request paralel tidak menembus saldo', async () => {
    await setShopSettings({ maxQtyPerProduct: 5 });
    const s = await shopper({ saldoAwal: 15000 });
    const candidates = (await catalogOf(s)).filter((p) => p.hargaEfektif <= 15000).slice(0, 8);
    expect(candidates.reduce((sum, p) => sum + p.hargaEfektif, 0)).toBeGreaterThan(15000);

    const results = await Promise.all(candidates.map((p) => setQty(s, p.id, 1)));
    const statuses = results.map((r) => r.status);
    expect(statuses).toContain(200);
    expect(statuses).toContain(422);
    const cart = (await s.get('/api/shop/cart')).body;
    expect(cart.totalBelanja).toBeLessThanOrEqual(15000);
    expect(cart.sisaSaldo).toBeGreaterThanOrEqual(0);
    expect(cart.items.map((i) => i.addSeq)).toEqual(cart.items.map((_, i) => i + 1));
  });

  it('qty negatif atau pecahan ditolak (400)', async () => {
    const s = await shopper();
    const [p] = await catalogOf(s);
    expect((await s.put(`/api/shop/cart/items/${p.id}`, { qty: -1 })).status).toBe(400);
    expect((await s.put(`/api/shop/cart/items/${p.id}`, { qty: 1.5 })).status).toBe(400);
  });
});

describe('Checkout & struk', () => {
  it('checkout dua kali (juga paralel) = satu order; snapshot beku; COMPLETED terkunci', async () => {
    const s = await shopper({ saldoAwal: 500000 });
    const [p1, p2] = await catalogOf(s);
    await setQty(s, p1.id, 2);
    await setQty(s, p2.id, 1);

    const [a, b] = await Promise.all([s.post('/api/shop/checkout'), s.post('/api/shop/checkout')]);
    expect([a.status, b.status]).toEqual([200, 200]);
    expect(a.body.orderId).toBe(b.body.orderId);
    expect([a.body.idempotent, b.body.idempotent].sort()).toEqual([false, true]);
    expect(a.body.nextRoute).toBe('/selesai');
    const again = await s.post('/api/shop/checkout');
    expect(again.body).toMatchObject({ orderId: a.body.orderId, idempotent: true });

    const { rows: orders } = await q('SELECT * FROM orders WHERE respondent_id = $1', [s.id]);
    expect(orders).toHaveLength(1);
    const total = p1.hargaEfektif * 2 + p2.hargaEfektif;
    expect(orders[0]).toMatchObject({
      saldo_awal: 500000,
      total_belanja: total,
      sisa_saldo: 500000 - total,
      jumlah_item: 3,
    });
    expect(orders[0].kriteria_dominan).not.toBeNull();

    await q("UPDATE products SET nama = 'Diubah admin' WHERE id = $1", [p1.id]);
    const receipt = await s.get('/api/shop/receipt');
    expect(receipt.status).toBe(200);
    expect(receipt.body).toMatchObject({
      orderId: a.body.orderId,
      totalBelanja: total,
      jumlahItem: 3,
    });
    expect(receipt.body.items.map((i) => [i.productId, i.qty, i.hargaSatuan])).toEqual([
      [p1.id, 2, p1.hargaEfektif],
      [p2.id, 1, p2.hargaEfektif],
    ]);
    expect(receipt.body.items[0].nama).toBe(p1.nama);
    await q('UPDATE products SET nama = $2 WHERE id = $1', [p1.id, p1.nama]);

    const { rows: status } = await q('SELECT status, finished_at FROM respondents WHERE id = $1', [
      s.id,
    ]);
    expect(status[0].status).toBe('COMPLETED');
    expect(status[0].finished_at).not.toBeNull();
    expect((await setQty(s, p1.id, 1)).status).toBe(403);
    expect((await s.get('/api/shop/catalog')).status).toBe(403);
    expect((await s.get('/api/survey/questions')).status).toBe(403);
    const types = (await eventsOf(s.id)).map((e) => e.type);
    expect(types.slice(-2)).toEqual(['STAGE_COMPLETE', 'CHECKOUT_SUCCESS']);
  });

  it('keranjang kosong → EMPTY_CART; struk belum tersedia sebelum selesai', async () => {
    const s = await shopper();
    await catalogOf(s);
    const res = await s.post('/api/shop/checkout');
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('EMPTY_CART');
    const receipt = await s.get('/api/shop/receipt');
    expect(receipt.status).toBe(403);
    expect(receipt.body.error.message).toBe('Struk belum tersedia.');
  });

  it('mutasi responden tanpa Origin yang benar → 403 CSRF_BLOCKED', async () => {
    const s = await shopper();
    const [p] = await catalogOf(s);
    for (const res of [
      await s.put(`/api/shop/cart/items/${p.id}`, { qty: 1 }).set('Origin', 'https://evil.test'),
      await s.post('/api/shop/checkout').set('Origin', 'https://evil.test'),
    ]) {
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_BLOCKED');
    }
    expect((await s.get('/api/shop/cart')).body.items).toHaveLength(0);
  });

  it('guard status pada keranjang, checkout, struk', async () => {
    const s = await shopper({ status: 'SURVEYING' });
    expect((await s.get('/api/shop/cart')).status).toBe(403);
    expect((await s.post('/api/shop/checkout')).status).toBe(403);
    expect((await s.get('/api/shop/receipt')).status).toBe(403);
  });
});

describe('Checkout: batas jumlah per produk', () => {
  it('menolak checkout bila admin menurunkan batas di bawah isi keranjang, lalu lolos setelah dikurangi', async () => {
    const s = await shopper();
    const cheap = (await catalogOf(s)).find((p) => p.kode === 'SHPU1');
    expect((await setQty(s, cheap.id, 5)).status).toBe(200);

    await setShopSettings({ maxQtyPerProduct: 2 });
    const rejected = await s.post('/api/shop/checkout');
    expect(rejected.status).toBe(422);
    expect(rejected.body.error).toMatchObject({
      code: 'QTY_EXCEEDS_LIMIT',
      details: { maxQtyPerProduct: 2 },
    });
    const orders = await q('SELECT count(*)::int AS n FROM orders WHERE respondent_id = $1', [
      s.id,
    ]);
    expect(orders.rows[0].n).toBe(0);

    expect((await setQty(s, cheap.id, 2)).status).toBe(200);
    expect((await s.post('/api/shop/checkout')).status).toBe(200);
  });
});
