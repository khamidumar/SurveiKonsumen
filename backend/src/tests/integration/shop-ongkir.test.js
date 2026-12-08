import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { clearRespondents, q } from '../helpers/db.js';
import { restoreShopFixtures, setShopSettings, shopper, useShopFixtures } from '../helpers/shop.js';

// SHPPA2 = Rp20.000 (ongkir Rp10.000), SHPPB1 = Rp15.000 (ongkir Rp5.000), lainnya gratis ongkir.
const ONGKIR = { SHPPA2: 10000, SHPPB1: 5000 };

const catalogOf = async (s) => (await s.get('/api/shop/catalog')).body.products;
const byKode = (products, kode) => products.find((p) => p.kode === kode);
const setQty = (s, productId, qty) => s.put(`/api/shop/cart/items/${productId}`, { qty });

async function setOngkir(values) {
  for (const [kode, ongkir] of Object.entries(values)) {
    await q('UPDATE products SET ongkir = $2 WHERE kode = $1', [kode, ongkir]);
  }
}

beforeAll(useShopFixtures);
beforeEach(async () => {
  await clearRespondents();
  await setShopSettings({ maxQtyPerProduct: 5 });
  await setOngkir(ONGKIR);
});
afterEach(() => setOngkir({ SHPPA2: 0, SHPPB1: 0 }));
afterAll(restoreShopFixtures);

describe('Ongkir per produk', () => {
  it('katalog menampilkan ongkir; produk tanpa ongkir = 0 (gratis ongkir)', async () => {
    const products = await catalogOf(await shopper());
    expect(byKode(products, 'SHPPA2').ongkir).toBe(10000);
    expect(byKode(products, 'SHPPB1').ongkir).toBe(5000);
    expect(byKode(products, 'SHPPC1').ongkir).toBe(0);
  });

  it('ongkir sekali per produk: qty tidak menggandakan ongkir', async () => {
    const s = await shopper({ saldoAwal: 500000 });
    const products = await catalogOf(s);
    const res = await setQty(s, byKode(products, 'SHPPA2').id, 3);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      totalBarang: 60000,
      totalOngkir: 10000,
      totalBelanja: 70000,
      sisaSaldo: 430000,
    });
    expect(res.body.items[0].ongkir).toBe(10000);
  });

  it('harga muat tapi harga + ongkir melebihi saldo → INSUFFICIENT_BALANCE', async () => {
    const s = await shopper({ saldoAwal: 25000 });
    const products = await catalogOf(s);
    const res = await setQty(s, byKode(products, 'SHPPA2').id, 1);
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('INSUFFICIENT_BALANCE');
    expect(res.body.error.details).toMatchObject({ saldoAwal: 25000, totalBelanja: 30000 });
    expect((await setQty(s, byKode(products, 'SHPPC1').id, 1)).status).toBe(200);
  });

  it('request paralel dengan ongkir tidak menembus saldo', async () => {
    const s = await shopper({ saldoAwal: 30000 });
    const products = await catalogOf(s);
    const results = await Promise.all([
      setQty(s, byKode(products, 'SHPPA2').id, 1), // 20.000 + 10.000
      setQty(s, byKode(products, 'SHPPB1').id, 1), // 15.000 + 5.000
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 422]);
    const cart = (await s.get('/api/shop/cart')).body;
    expect(cart.totalBelanja).toBeLessThanOrEqual(30000);
    expect(cart.totalBelanja).toBe(cart.totalBarang + cart.totalOngkir);
  });

  it('checkout membekukan ongkir; perubahan admin sesudahnya tidak mengubah order & katalog', async () => {
    const s = await shopper({ saldoAwal: 500000 });
    const products = await catalogOf(s);
    await setQty(s, byKode(products, 'SHPPA2').id, 2);
    await setQty(s, byKode(products, 'SHPPC1').id, 1);

    await setOngkir({ SHPPA2: 99000 });
    expect(byKode(await catalogOf(s), 'SHPPA2').ongkir).toBe(10000);

    expect((await s.post('/api/shop/checkout')).status).toBe(200);
    const { rows: orders } = await q(
      'SELECT id, total_belanja, total_ongkir, sisa_saldo FROM orders WHERE respondent_id = $1',
      [s.id],
    );
    expect(orders[0]).toMatchObject({
      total_belanja: 40000 + 8000 + 10000,
      total_ongkir: 10000,
      sisa_saldo: 500000 - 58000,
    });
    const { rows: items } = await q(
      'SELECT kode, ongkir, subtotal FROM order_items WHERE order_id = $1 ORDER BY add_seq',
      [orders[0].id],
    );
    expect(items).toEqual([
      { kode: 'SHPPA2', ongkir: 10000, subtotal: 40000 },
      { kode: 'SHPPC1', ongkir: 0, subtotal: 8000 },
    ]);

    const receipt = (await s.get('/api/shop/receipt')).body;
    expect(receipt).toMatchObject({ totalBelanja: 58000, totalOngkir: 10000, totalBarang: 48000 });
    expect(receipt.items.map((i) => i.ongkir)).toEqual([10000, 0]);
  });

  it('snapshot katalog lama tanpa field ongkir dibaca 0', async () => {
    const s = await shopper({ saldoAwal: 500000 });
    await catalogOf(s);
    await q("UPDATE product_displays SET snapshot = snapshot - 'ongkir' WHERE respondent_id = $1", [
      s.id,
    ]);
    const products = await catalogOf(s);
    expect(byKode(products, 'SHPPA2').ongkir).toBe(0);
    const res = await setQty(s, byKode(products, 'SHPPA2').id, 1);
    expect(res.body).toMatchObject({ totalOngkir: 0, totalBelanja: 20000 });
  });
});
