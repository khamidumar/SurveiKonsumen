import { afterEach, describe, expect, it } from 'vitest';

import { completedShopper, useAdminDataFixtures } from '../helpers/admin-data.js';
import { api } from '../helpers/app.js';
import { insertRespondent, q } from '../helpers/db.js';
import { shopper } from '../helpers/shop.js';

const ctx = useAdminDataFixtures();

const stats = (query = '') => api().get(`/api/admin/stats${query}`).set('Cookie', ctx.admin.cookie);
const shopping = () => api().get('/api/admin/stats/shopping').set('Cookie', ctx.admin.cookie);

const jakartaDate = (msAgo) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(Date.now() - msAgo);

const setDuration = (id, seconds) =>
  q(
    `UPDATE respondents SET started_at = finished_at - make_interval(secs => $2)
      WHERE id = $1`,
    [id, seconds],
  );

/**
 * 4 responden asli + 1 pratinjau: dua selesai (10 menit dan 1 menit), satu SURVEYING gagal
 * cek perhatian dan mendaftar 3 hari lalu, satu SHOPPING ber-flag duplikat dengan keranjang.
 */
async function seedMix() {
  await q("UPDATE products SET ongkir = 5000 WHERE kode = 'SHPPC1'");
  const slow = await completedShopper({
    gender: 'LAKI_LAKI',
    pendapatan: '3_5JT',
    paylater: 'SESEKALI',
  });
  const fast = await completedShopper({
    gender: 'PEREMPUAN',
    pendapatan: 'LT_1JT',
    paylater: 'TIDAK_TAHU',
  });
  await setDuration(slow.id, 600);
  await setDuration(fast.id, 60);
  const surveying = await insertRespondent({ status: 'SURVEYING', attention_passed: false });
  await q("UPDATE respondents SET started_at = now() - interval '3 days' WHERE id = $1", [
    surveying.id,
  ]);
  const cart = await shopper();
  const products = (await cart.get('/api/shop/catalog')).body.products;
  await cart.put(`/api/shop/cart/items/${products[0].id}`, { qty: 1 });
  await q('UPDATE respondents SET dup_flag = true WHERE id = $1', [cart.id]);
  await insertRespondent({ status: 'COMPLETED', is_preview: true, dup_flag: true });
  return { slow, fast, surveying, cart };
}

afterEach(() => q("UPDATE products SET ongkir = 0 WHERE kode = 'SHPPC1'"));

describe('GET /api/admin/stats (dashboard)', () => {
  it('harian 14 hari (default) mengisi hari kosong 0, zona Asia/Jakarta, pratinjau dikecualikan', async () => {
    await seedMix();
    const res = await stats();
    expect(res.status).toBe(200);
    const { daily } = res.body;
    expect(daily).toHaveLength(14);
    expect(daily.at(-1).day).toBe(jakartaDate(0));
    expect(daily.reduce((n, d) => n + d.registered, 0)).toBe(4);
    expect(daily.reduce((n, d) => n + d.completed, 0)).toBe(2);
    const threeDaysAgo = daily.find((d) => d.day === jakartaDate(3 * 86_400_000));
    expect(threeDaysAgo.registered).toBeGreaterThanOrEqual(1);
    expect(daily.some((d) => d.registered === 0 && d.completed === 0)).toBe(true);
  });

  it('days=30 → 30 baris; nilai lain ditolak 400', async () => {
    expect((await stats('?days=30')).body.daily).toHaveLength(30);
    const bad = await stats('?days=7');
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');
    expect((await stats('?days=14&x=1')).status).toBe(400);
  });

  it('corong tahap: daftar → survei selesai → isi keranjang → checkout', async () => {
    await seedMix();
    const { funnel } = (await stats()).body;
    expect(funnel).toEqual({ registered: 4, surveyDone: 3, cartFilled: 3, completed: 2 });
  });

  it('kualitas data: terlalu cepat, gagal cek perhatian, duplikat; tanpa PII dan tanpa pratinjau', async () => {
    const { slow, fast, surveying, cart } = await seedMix();
    const { quality } = (await stats()).body;
    expect(quality.total).toBe(3);
    const reasons = Object.fromEntries(quality.items.map((i) => [i.id, i.reasons]));
    expect(reasons[fast.id]).toEqual(['TOO_FAST']);
    expect(reasons[surveying.id]).toEqual(['ATTENTION_FAILED']);
    expect(reasons[cart.id]).toEqual(['DUPLICATE']);
    expect(reasons[slow.id]).toBeUndefined();
    expect(quality.items.find((i) => i.id === fast.id)).toMatchObject({
      kode: expect.stringMatching(/^R-\d{5}$/),
      durationSeconds: 60,
    });
    const body = JSON.stringify(quality);
    expect(body).not.toContain('=SUM(A1)');
    expect(body).not.toMatch(/nama|tanggal/i);
  });
});

describe('GET /api/admin/stats/shopping', () => {
  it('ringkasan kosong saat belum ada yang checkout', async () => {
    const res = await shopping();
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      orders: 0,
      avgTotalBelanja: 0,
      byKriteria: [],
      topProducts: [],
      shipping: { free: { displayed: 0, purchased: 0 }, paid: { displayed: 0, purchased: 0 } },
      byGender: [],
      byPendapatan: [],
    });
  });

  it('rata-rata, kriteria, produk teratas, ongkir, notif saldo kurang, pendapatan & PayLater', async () => {
    const { slow, fast } = await seedMix();
    const body = (await shopping()).body;
    expect(body.orders).toBe(2);
    expect(body.avgTotalBelanja).toBe(Math.round((slow.saldoAwal + fast.saldoAwal) / 2));
    expect(body.avgSisaSaldo).toBe(0);
    expect(body.insufficientBalanceRespondents).toBe(2);

    // Seed katalog sama → produk pertama sama untuk kedua pembeli (qty 2 masing-masing).
    expect(body.topProducts[0]).toMatchObject({ kode: slow.products[0].kode, qty: 4, buyers: 2 });
    const { rows } = await q('SELECT kriteria FROM products WHERE kode = $1', [
      slow.products[0].kode,
    ]);
    expect(body.byKriteria).toEqual([
      expect.objectContaining({ key: rows[0].kriteria, qty: 4, buyers: 2 }),
    ]);
    expect(body.byKriteria[0].label).not.toBe(body.byKriteria[0].key);

    // 3 katalog (2 pembeli + 1 keranjang) × 14 produk; SHPPC1 satu-satunya berongkir.
    const { free, paid } = body.shipping;
    expect(free.displayed + paid.displayed).toBe(42);
    expect(paid.displayed).toBe(3);
    expect(free.purchased + paid.purchased).toBe(2);

    expect(body.byGender.map((r) => r.key)).toEqual(['LAKI_LAKI', 'PEREMPUAN']);
    expect(body.byGender[1]).toMatchObject({
      label: 'Perempuan',
      orders: 1,
      avgTotalBelanja: fast.saldoAwal,
    });
    expect(body.byPendapatan.map((r) => r.key)).toEqual(['LT_1JT', '3_5JT']);
    expect(body.byPendapatan[0]).toMatchObject({
      label: '< Rp1 juta',
      orders: 1,
      avgTotalBelanja: fast.saldoAwal,
    });
    expect(body.byPaylater.map((r) => r.key)).toEqual(['SESEKALI', 'TIDAK_TAHU']);
  });
});
