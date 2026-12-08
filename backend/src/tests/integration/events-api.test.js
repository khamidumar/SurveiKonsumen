import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { withTransaction } from '../../db/transaction.js';
import { recordBehaviorEvent } from '../../services/behavior.service.js';
import { api, ORIGIN } from '../helpers/app.js';
import { clearRespondents, q } from '../helpers/db.js';
import {
  insertLateProduct,
  restoreShopFixtures,
  setShopSettings,
  shopper,
  useShopFixtures,
} from '../helpers/shop.js';

const TS = '2026-12-07T10:00:00.000Z';
const ev = (type, extra = {}) => ({ type, clientTs: TS, ...extra });
const send = (s, events) => s.post('/api/events', { events });

async function eventsOf(respondentId) {
  const { rows } = await q(
    `SELECT type, product_id, qty, duration_ms, meta FROM behavior_events
      WHERE respondent_id = $1 ORDER BY server_ts, id`,
    [respondentId],
  );
  return rows;
}

/** Responden SHOPPING dengan katalog sudah dibuat; kembalikan id produk pertama. */
async function shopperWithCatalog() {
  const s = await shopper();
  const catalog = await s.get('/api/shop/catalog');
  return { s, productId: catalog.body.products[0].id };
}

beforeAll(useShopFixtures);
beforeEach(async () => {
  await clearRespondents();
  await setShopSettings({ maxQtyPerProduct: 5 });
});
afterAll(restoreShopFixtures);

describe('POST /api/events', () => {
  it('401 tanpa sesi; 403 tanpa Origin yang benar; JSON rusak → INVALID_BODY', async () => {
    const anon = await api()
      .post('/api/events')
      .set('Origin', ORIGIN())
      .send({ events: [ev('CATEGORY_FILTER')] });
    expect(anon.status).toBe(401);

    const s = await shopper();
    const noOrigin = await api()
      .post('/api/events')
      .set('Cookie', s.cookie)
      .send({ events: [ev('CATEGORY_FILTER')] });
    expect(noOrigin.status).toBe(403);
    expect(noOrigin.body.error.code).toBe('CSRF_BLOCKED');

    const broken = await s
      .post('/api/events')
      .set('Content-Type', 'application/json')
      .send('{"events":');
    expect(broken.status).toBe(400);
    expect(broken.body.error.code).toBe('INVALID_BODY');
  });

  it('menyimpan event klien sesuai urutan, membuang tipe server-only', async () => {
    const { s, productId } = await shopperWithCatalog();
    const res = await send(s, [
      ev('PRODUCT_VIEW_OPEN', { productId }),
      ev('CART_ADD', { productId, qty: 5 }),
      ev('PRODUCT_VIEW_CLOSE', { productId, durationMs: 1200 }),
      ev('CATEGORY_FILTER', { meta: { kategori: 'Fashion' } }),
      ev('CHECKOUT_CONFIRM_OPEN'),
      ev('CHECKOUT_CONFIRM_CANCEL'),
    ]);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, accepted: 5, ignored: 1 });

    const rows = await eventsOf(s.id);
    expect(rows.map((r) => r.type)).toEqual([
      'PRODUCT_VIEW_OPEN',
      'PRODUCT_VIEW_CLOSE',
      'CATEGORY_FILTER',
      'CHECKOUT_CONFIRM_OPEN',
      'CHECKOUT_CONFIRM_CANCEL',
    ]);
    expect(rows[0]).toMatchObject({ product_id: productId, duration_ms: null, meta: null });
    expect(rows[1]).toMatchObject({ product_id: productId, duration_ms: 1200 });
    expect(rows[2].meta).toEqual({ kategori: 'Fashion' });
    const { rows: ts } = await q(
      'SELECT client_ts FROM behavior_events WHERE respondent_id = $1 LIMIT 1',
      [s.id],
    );
    expect(ts[0].client_ts.toISOString()).toBe(TS);
  });

  it('400: batch > 50, kosong, enum/field tak dikenal, durasi/clientTs tidak valid', async () => {
    const s = await shopper();
    const cases = [
      Array.from({ length: 51 }, () => ev('CATEGORY_FILTER')),
      [],
      [ev('HACK')],
      [ev('CATEGORY_FILTER', { extra: 1 })],
      [ev('PRODUCT_VIEW_CLOSE', { durationMs: -1 })],
      [ev('PRODUCT_VIEW_CLOSE', { durationMs: 1_800_001 })],
      [ev('PRODUCT_VIEW_CLOSE', { durationMs: 1.5 })],
      [{ type: 'CATEGORY_FILTER', clientTs: 'bukan-tanggal' }],
      [{ type: 'CATEGORY_FILTER' }],
    ];
    for (const events of cases) {
      const res = await send(s, events);
      expect(res.status, JSON.stringify(events).slice(0, 80)).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
    expect(await eventsOf(s.id)).toEqual([]);
  });

  it('400: meta berisi PII, terlalu besar, atau bukan primitif', async () => {
    const s = await shopper();
    const pii = await send(s, [ev('CATEGORY_FILTER', { meta: { Nama: 'Budi' } })]);
    expect(pii.status).toBe(400);
    expect(pii.body.error.message).toBe('Meta tidak boleh berisi data pribadi.');
    const big = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`k${i}`, 'x'.repeat(150)]));
    expect((await send(s, [ev('CATEGORY_FILTER', { meta: big })])).status).toBe(400);
    expect((await send(s, [ev('CATEGORY_FILTER', { meta: { a: { b: 1 } } })])).status).toBe(400);
    expect(await eventsOf(s.id)).toEqual([]);
  });

  it('productId wajib untuk tampilan produk dan harus ada di katalog responden', async () => {
    const { s, productId } = await shopperWithCatalog();
    const missing = await send(s, [ev('PRODUCT_VIEW_OPEN')]);
    expect(missing.status).toBe(400);
    expect(missing.body.error.message).toBe('productId wajib untuk event tampilan produk.');

    // Produk aktif yang dibuat setelah katalog dibekukan tetap di luar katalog responden ini.
    const late = await insertLateProduct();
    try {
      for (const id of [late.id, 'bukan-uuid']) {
        const res = await send(s, [
          ev('PRODUCT_VIEW_OPEN', { productId }),
          ev('PRODUCT_VIEW_OPEN', { productId: id }),
        ]);
        expect(res.status).toBe(422);
        expect(res.body.error.code).toBe('PRODUCT_NOT_IN_CATALOG');
      }
    } finally {
      await late.remove();
    }
    expect(await eventsOf(s.id)).toEqual([]);
  });

  it('SURVEYING diterima; REGISTERED/COMPLETED diabaikan diam-diam', async () => {
    const surveying = await shopper({ status: 'SURVEYING' });
    expect((await send(surveying, [ev('CATEGORY_FILTER')])).body).toMatchObject({ accepted: 1 });

    for (const status of ['REGISTERED', 'COMPLETED']) {
      const s = await shopper({ status });
      const res = await send(s, [ev('CATEGORY_FILTER'), ev('CHECKOUT_CONFIRM_OPEN')]);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ ok: true, accepted: 0, ignored: 2 });
      expect(await eventsOf(s.id)).toEqual([]);
    }
  });

  it('rate limit per responden: permintaan ke-61 dalam semenit → 429', async () => {
    const s = await shopper();
    for (let i = 0; i < 60; i += 1) {
      expect((await send(s, [ev('CATEGORY_FILTER')])).status).toBe(200);
    }
    const limited = await send(s, [ev('CATEGORY_FILTER')]);
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe('RATE_LIMITED');
  });
});

describe('Event server di dalam transaksi aksi', () => {
  it('gagal mencatat event tidak menggagalkan aksi utama (SAVEPOINT)', async () => {
    const s = await shopper();
    const ok = await withTransaction(async (client) => {
      await client.query('UPDATE respondents SET saldo_awal = 55555 WHERE id = $1', [s.id]);
      // Tipe di luar enum memicu error SQL; transaksi luar harus tetap bisa COMMIT.
      const recorded = await recordBehaviorEvent(client, s.id, { type: 'TIDAK_ADA' });
      await recordBehaviorEvent(client, s.id, { type: 'CHECKOUT_SUCCESS', meta: { x: 1 } });
      return recorded;
    });
    expect(ok).toBe(false);
    const { rows } = await q('SELECT saldo_awal FROM respondents WHERE id = $1', [s.id]);
    expect(rows[0].saldo_awal).toBe(55555);
    expect((await eventsOf(s.id)).map((r) => r.type)).toEqual(['CHECKOUT_SUCCESS']);
  });
});
