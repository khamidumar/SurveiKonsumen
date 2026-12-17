import { describe, expect, it } from 'vitest';

import { completedShopper, useAdminDataFixtures } from '../helpers/admin-data.js';
import { api, ORIGIN, resetLimits } from '../helpers/app.js';
import { q } from '../helpers/db.js';
import { shopper } from '../helpers/shop.js';

const ctx = useAdminDataFixtures();

describe('Responden admin', () => {
  it('daftar: tanpa pratinjau, filter, pencarian aman, sortir, pagination', async () => {
    const a = await shopper({ status: 'SURVEYING' });
    const b = await shopper({ status: 'COMPLETED' });
    const c = await shopper({ status: 'COMPLETED' });
    const preview = await shopper();
    await q("UPDATE respondents SET nama = 'Siti 100%' WHERE id = $1", [a.id]);
    await q("UPDATE respondents SET nama = 'Budi', usia = 30 WHERE id = $1", [b.id]);
    await q("UPDATE respondents SET nama = 'Andi', usia = 20 WHERE id = $1", [c.id]);
    await q('UPDATE respondents SET is_preview = true WHERE id = $1', [preview.id]);
    await q("UPDATE respondents SET gender = 'PEREMPUAN' WHERE id = $1", [a.id]);
    const get = (query) =>
      api().get(`/api/admin/respondents?${query}`).set('Cookie', ctx.admin.cookie);

    const all = await get('');
    expect(all.status).toBe(200);
    expect(all.body.pagination).toEqual({ page: 1, pageSize: 20, total: 3, totalPages: 1 });
    expect(all.body.items[0]).toMatchObject({ idResponden: expect.stringMatching(/^R-\d{5}$/) });

    expect((await get('status=COMPLETED')).body.items).toHaveLength(2);
    expect((await get('gender=PEREMPUAN')).body.items.map((r) => r.id)).toEqual([a.id]);
    expect((await get('gender=LAKI_LAKI')).body.items.map((r) => r.id).sort()).toEqual(
      [b.id, c.id].sort(),
    );
    expect((await get('gender=PEREMPUAN&status=COMPLETED')).body.items).toHaveLength(0);
    expect((await get('gender=')).body.items).toHaveLength(3); // kosong = semua
    expect((await get('gender=LAINNYA')).status).toBe(400);
    expect((await get('q=100%25')).body.items.map((r) => r.id)).toEqual([a.id]);
    expect((await get('q=%25')).body.items.map((r) => r.id)).toEqual([a.id]); // % literal
    expect(
      (await get('sort=usia&order=asc&status=COMPLETED')).body.items.map((r) => r.nama),
    ).toEqual(['Andi', 'Budi']);
    const page2 = (await get('pageSize=2&page=2&sort=nama&order=asc')).body;
    expect(page2.items.map((r) => r.nama)).toEqual(['Siti 100%']);
    expect(page2.pagination.totalPages).toBe(2);

    await q("UPDATE respondents SET started_at = '2026-03-01T16:59:00Z' WHERE id = $1", [b.id]); // 23:59 WIB 1 Mar
    await q("UPDATE respondents SET started_at = '2026-03-01T17:00:00Z' WHERE id = $1", [c.id]); // 00:00 WIB 2 Mar
    expect(
      (await get('dateFrom=2026-03-01&dateTo=2026-03-01')).body.items.map((r) => r.id),
    ).toEqual([b.id]);
    expect(
      (await get('dateFrom=2026-03-02&dateTo=2026-03-02')).body.items.map((r) => r.id),
    ).toEqual([c.id]);

    for (const bad of [
      'sort=seed',
      'order=up',
      'pageSize=101',
      'dateFrom=2026-02-30',
      'dateFrom=2026-03-02&dateTo=2026-03-01',
      'x=1',
    ]) {
      expect((await get(bad)).status, bad).toBe(400);
    }
  });

  it('detail: jawaban, katalog (dilihat/dibeli), order beku, event; 404 bila tidak ada', async () => {
    const s = await completedShopper({ nama: 'Detail Uji' });
    const res = await api().get(`/api/admin/respondents/${s.id}`).set('Cookie', ctx.admin.cookie);
    expect(res.status).toBe(200);
    const body = res.body;
    expect(body.respondent).toMatchObject({
      nama: 'Detail Uji',
      status: 'COMPLETED',
      tanggalLahir: '2000-01-01',
      gender: 'LAKI_LAKI',
      pendapatan: '3_5JT',
      paylater: 'SESEKALI',
    });
    expect(body.respondent.durations).toHaveProperty('totalMinutes');
    expect(body.answers.map((a) => a.value)).toEqual([1, 2]);
    expect(body.catalog).toHaveLength(14);
    expect(body.catalog.find((p) => p.productId === s.products[0].id)).toMatchObject({
      dilihatDetail: true,
      dibeli: true,
    });
    expect(body.order.items).toHaveLength(1);
    expect(body.events.find((e) => e.type === 'PRODUCT_VIEW_OPEN').productKode).toBe(
      s.products[0].kode,
    );

    for (const id of ['00000000-0000-4000-8000-000000000000', 'bukan-uuid']) {
      const missing = await api()
        .get(`/api/admin/respondents/${id}`)
        .set('Cookie', ctx.admin.cookie);
      expect(missing.status).toBe(404);
      expect(missing.body.error.code).toBe('NOT_FOUND');
    }
  });
});

describe('POST /api/admin/danger/purge-respondents', () => {
  const purge = (body, origin = ORIGIN()) =>
    api()
      .post('/api/admin/danger/purge-respondents')
      .set('Cookie', ctx.admin.cookie)
      .set('Origin', origin)
      .send(body);

  it('butuh Origin, kata HAPUS, dan password benar', async () => {
    await shopper();
    expect(
      (await purge({ confirmation: 'HAPUS', password: ctx.admin.password }, 'https://jahat.test'))
        .status,
    ).toBe(403);
    expect((await purge({ confirmation: 'hapus', password: ctx.admin.password })).status).toBe(400);
    const wrong = await purge({ confirmation: 'HAPUS', password: 'salah-sekali' });
    expect(wrong.status).toBe(401);
    expect(wrong.body.error.message).toBe('Password admin salah.');
    const { rows } = await q('SELECT count(*)::int AS n FROM respondents');
    expect(rows[0].n).toBe(1);
  });

  it('menghapus responden + turunan, tidak menyentuh soal/produk/pengaturan; tercatat di audit', async () => {
    await completedShopper();
    const before = await q(
      `SELECT (SELECT count(*) FROM questions)::int AS q, (SELECT count(*) FROM products)::int AS p,
              (SELECT count(*) FROM behavior_events)::int AS e`,
    );
    const res = await purge({ confirmation: 'HAPUS', password: ctx.admin.password });
    expect(res.status).toBe(200);
    expect(res.body.deleted).toMatchObject({
      respondents: 1,
      answers: 2,
      productDisplays: 14,
      orders: 1,
      behaviorEvents: before.rows[0].e,
    });
    const after = await q(
      `SELECT (SELECT count(*) FROM respondents)::int AS r, (SELECT count(*) FROM behavior_events)::int AS e,
              (SELECT count(*) FROM order_items)::int AS i, (SELECT count(*) FROM questions)::int AS q,
              (SELECT count(*) FROM products)::int AS p`,
    );
    expect(after.rows[0]).toEqual({ r: 0, e: 0, i: 0, q: before.rows[0].q, p: before.rows[0].p });
    const { rows: audit } = await q(
      "SELECT actor, detail FROM audit_logs WHERE action = 'ADMIN_PURGE_RESPONDENTS' ORDER BY id DESC LIMIT 1",
    );
    expect(audit[0].actor).toBe(ctx.admin.email);
    expect(audit[0].detail.deleted.respondents).toBe(1);
  });
});

describe('POST /api/admin/respondents/delete', () => {
  const del = (body, origin = ORIGIN()) =>
    api()
      .post('/api/admin/respondents/delete')
      .set('Cookie', ctx.admin.cookie)
      .set('Origin', origin)
      .send(body);
  const count = async () => (await q('SELECT count(*)::int AS n FROM respondents')).rows[0].n;

  it('menolak Origin asing, konfirmasi salah, ids tidak sah, dan password salah', async () => {
    const a = await shopper();
    const body = { ids: [a.id], confirmation: 'HAPUS', password: ctx.admin.password };
    expect((await del(body, 'https://jahat.test')).status).toBe(403);
    expect((await del({ ...body, confirmation: 'hapus' })).status).toBe(400);
    expect((await del({ ...body, ids: [] })).status).toBe(400);
    expect((await del({ ...body, ids: ['x'] })).status).toBe(400);
    const wrong = await del({ ...body, password: 'salah-sekali' });
    expect(wrong.status).toBe(401);
    expect(await count()).toBe(1);
  });

  it('hanya menghapus responden terpilih beserta turunannya; audit tanpa nama', async () => {
    const a = await completedShopper();
    const b = await shopper({ status: 'SURVEYING' });
    const c = await shopper({ status: 'SURVEYING' });
    const before = await q(
      'SELECT (SELECT count(*) FROM questions)::int AS q, (SELECT count(*) FROM products)::int AS p',
    );
    const res = await del({
      ids: [a.id, b.id, '00000000-0000-4000-8000-000000000000'],
      confirmation: 'HAPUS',
      password: ctx.admin.password,
    });
    expect(res.status).toBe(200);
    expect(res.body.deleted).toMatchObject({ respondents: 2, orders: 1 });
    const left = await q('SELECT id FROM respondents');
    expect(left.rows.map((r) => r.id)).toEqual([c.id]);
    const orphans = await q(
      `SELECT (SELECT count(*) FROM answers WHERE respondent_id IN ($1, $2))::int AS a,
              (SELECT count(*) FROM behavior_events WHERE respondent_id IN ($1, $2))::int AS e,
              (SELECT count(*) FROM questions)::int AS q, (SELECT count(*) FROM products)::int AS p`,
      [a.id, b.id],
    );
    expect(orphans.rows[0]).toEqual({ a: 0, e: 0, q: before.rows[0].q, p: before.rows[0].p });
    const { rows: audit } = await q(
      "SELECT actor, detail FROM audit_logs WHERE action = 'ADMIN_DELETE_RESPONDENTS' ORDER BY id DESC LIMIT 1",
    );
    expect(audit[0].actor).toBe(ctx.admin.email);
    expect(audit[0].detail.ids).toEqual(expect.arrayContaining([a.id, b.id]));
    expect(JSON.stringify(audit[0].detail)).not.toMatch(/nama/i);
  });

  it('tidak menyentuh responden pratinjau', async () => {
    const preview = await shopper();
    await q('UPDATE respondents SET is_preview = true WHERE id = $1', [preview.id]);
    const res = await del({
      ids: [preview.id],
      confirmation: 'HAPUS',
      password: ctx.admin.password,
    });
    expect(res.status).toBe(200);
    expect(res.body.deleted.respondents).toBe(0);
    expect(await count()).toBe(1);
  });
});

describe('Daftar responden: sortir kolom yang bisa kosong', () => {
  it.each(['asc', 'desc'])('finishedAt %s: yang belum selesai selalu di bawah', async (order) => {
    const open = await shopper({ status: 'SHOPPING' });
    const early = await shopper({ status: 'COMPLETED' });
    const late = await shopper({ status: 'COMPLETED' });
    await q("UPDATE respondents SET finished_at = '2026-12-01' WHERE id = $1", [early.id]);
    await q("UPDATE respondents SET finished_at = '2026-12-02' WHERE id = $1", [late.id]);

    const res = await api()
      .get(`/api/admin/respondents?sort=finishedAt&order=${order}`)
      .set('Cookie', ctx.admin.cookie);
    const done = order === 'asc' ? [early.id, late.id] : [late.id, early.id];
    expect(res.body.items.map((r) => r.id)).toEqual([...done, open.id]);
  });
});

describe('konfirmasi password untuk hapus data: rate limit', () => {
  const post = (path, body) =>
    api().post(path).set('Cookie', ctx.admin.cookie).set('Origin', ORIGIN()).send(body);

  it('setelah 10 percobaan, password benar pun ditolak 429 di kedua endpoint', async () => {
    resetLimits();
    const a = await shopper();
    const purge = (password) =>
      post('/api/admin/danger/purge-respondents', { confirmation: 'HAPUS', password });
    const del = (password) =>
      post('/api/admin/respondents/delete', { ids: [a.id], confirmation: 'HAPUS', password });
    try {
      for (let i = 0; i < 5; i += 1) {
        expect((await purge(`tebakan-${i}`)).status).toBe(401);
        expect((await del(`tebakan-${i}`)).status).toBe(401);
      }
      for (const res of [await purge(ctx.admin.password), await del(ctx.admin.password)]) {
        expect(res.status).toBe(429);
        expect(res.body.error.code).toBe('RATE_LIMITED');
      }
      const { rows } = await q('SELECT count(*)::int AS n FROM respondents WHERE id = $1', [a.id]);
      expect(rows[0].n).toBe(1);
    } finally {
      resetLimits();
    }
  });
});
