import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { getPool } from '../../db/pool.js';
import * as repo from '../../repositories/respondent.repo.js';
import { hashSessionToken } from '../../lib/respondent-session.js';
import { api, ensureAdmin, ORIGIN } from '../helpers/app.js';
import { clearRespondents, insertRespondent, q } from '../helpers/db.js';
import { resetQuestionsToSeed } from '../helpers/questions.js';

let admin;

const get = (path) => api().get(path).set('Cookie', admin.cookie);
const close = (origin = ORIGIN()) =>
  api()
    .post('/api/admin/respondents/close-unfinished')
    .set('Cookie', admin.cookie)
    .set('Origin', origin)
    .send({});
const activeCount = async () => (await get('/api/admin/questions')).body.activeRespondentCount;
const unfinishedCount = async () => (await get('/api/admin/respondents')).body.unfinishedCount;
const autoCloseDays = (days) => q('UPDATE settings SET auto_close_days = $1 WHERE id = 1', [days]);
const idleFor = (hours, extra = {}) =>
  insertRespondent({ last_active_at: new Date(Date.now() - hours * 3600_000), ...extra });

beforeAll(async () => {
  admin = await ensureAdmin('admin-close@survei.test');
});
beforeEach(async () => {
  await resetQuestionsToSeed();
  await clearRespondents();
  await autoCloseDays(2);
});
afterAll(async () => {
  await clearRespondents();
  await autoCloseDays(2);
  await resetQuestionsToSeed();
});

describe('hitungan "masih mengisi survei"', () => {
  it('hanya SURVEYING asli; yang belanja, selesai, dan pratinjau tidak dihitung', async () => {
    await insertRespondent({ status: 'SURVEYING' });
    await insertRespondent({ status: 'SHOPPING' });
    await insertRespondent({ status: 'COMPLETED' });
    await insertRespondent({ status: 'SURVEYING', is_preview: true });
    expect(await activeCount()).toBe(1);
  });

  it('yang diam lebih lama dari batas hari tidak dihitung', async () => {
    await idleFor(47);
    await idleFor(49);
    expect(await activeCount()).toBe(1);
  });

  it('batas 0 mematikan otomatis', async () => {
    await idleFor(24 * 30);
    await autoCloseDays(0);
    expect(await activeCount()).toBe(1);
  });
});

describe('POST /api/admin/respondents/close-unfinished', () => {
  it('menolak Origin asing tanpa mengubah apa pun', async () => {
    await idleFor(1);
    expect((await close('https://jahat.test')).status).toBe(403);
    expect(await activeCount()).toBe(1);
  });

  it('menandai yang belum selesai tanpa mengubah status; idempoten', async () => {
    const surveying = await idleFor(1);
    const shopping = await idleFor(1, { status: 'SHOPPING' });
    const completed = await idleFor(1, { status: 'COMPLETED' });
    const preview = await idleFor(1, { is_preview: true });
    expect(await unfinishedCount()).toBe(2);

    const res = await close();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ closed: 2 });
    expect(await activeCount()).toBe(0);
    expect(await unfinishedCount()).toBe(0);

    const { rows } = await q('SELECT id, status, closed_at FROM respondents');
    const byId = new Map(rows.map((r) => [r.id, r]));
    expect(byId.get(surveying.id).status).toBe('SURVEYING');
    expect(byId.get(shopping.id).status).toBe('SHOPPING');
    expect(byId.get(completed.id).closed_at).toBeNull();
    expect(byId.get(preview.id).closed_at).toBeNull();

    expect((await close()).body).toEqual({ closed: 0 });
  });

  it('yang sudah dianggap selesai otomatis tidak ikut dihitung tombol', async () => {
    await idleFor(72);
    expect(await unfinishedCount()).toBe(0);
    expect((await close()).body).toEqual({ closed: 0 });
  });

  it('audit berisi jumlah saja', async () => {
    await idleFor(1);
    await close();
    const { rows } = await q(
      "SELECT actor, detail FROM audit_logs WHERE action = 'ADMIN_CLOSE_RESPONDENTS' ORDER BY id DESC LIMIT 1",
    );
    expect(rows[0]).toEqual({ actor: admin.email, detail: { closed: 1 } });
  });

  it('jawaban tetap ada', async () => {
    const r = await idleFor(1);
    await q(
      `INSERT INTO answers (respondent_id, question_id, value, question_text_snap)
       SELECT $1, id, 3, text FROM questions WHERE is_active = true LIMIT 2`,
      [r.id],
    );
    await close();
    const { rows } = await q('SELECT count(*)::int AS n FROM answers');
    expect(rows[0].n).toBe(2);
  });
});

describe('responden kembali', () => {
  it('membuka lagi link di browser yang sama: terhitung aktif lagi', async () => {
    const token = 'token-responden-kembali';
    await idleFor(1, { token_hash: hashSessionToken(token) });
    await close();
    expect(await activeCount()).toBe(0);
    const res = await api().get('/api/me').set('Cookie', `rid=${token}`);
    expect(res.status).toBe(200);
    await vi.waitFor(async () => expect(await activeCount()).toBe(1));
  });

  it('aktivitas sesaat setelah tombol diklik tidak tertahan throttle 1 menit', async () => {
    const r = await insertRespondent();
    await close();
    expect(await activeCount()).toBe(0);
    await repo.touchLastActive(getPool(), r.id);
    expect(await activeCount()).toBe(1);
  });
});

describe('daftar responden: sampai mana', () => {
  it('soal terjawab dan total memakai urutan soal beku bila ada', async () => {
    const { rows } = await q('SELECT id, text FROM questions WHERE is_active = true LIMIT 3');
    const r = await insertRespondent({ question_order: rows.map((x) => x.id) });
    await q(
      `INSERT INTO answers (respondent_id, question_id, value, question_text_snap)
       VALUES ($1, $2, 3, 'x')`,
      [r.id, rows[0].id],
    );
    const res = await get('/api/admin/respondents');
    expect(res.body.items[0]).toMatchObject({ answeredCount: 1, totalQuestions: 3 });
  });

  it('belum membuka survei: total = soal aktif saat ini', async () => {
    await insertRespondent();
    const { rows } = await q('SELECT count(*)::int AS n FROM questions WHERE is_active = true');
    const res = await get('/api/admin/respondents');
    expect(res.body.items[0]).toMatchObject({ answeredCount: 0, totalQuestions: rows[0].n });
  });
});

describe('pengaturan autoCloseDays', () => {
  const put = async (patch) => {
    const current = (await get('/api/admin/settings')).body;
    const fields = { ...current };
    delete fields.id;
    delete fields.updatedAt;
    return api()
      .put('/api/admin/settings')
      .set('Cookie', admin.cookie)
      .set('Origin', ORIGIN())
      .send({ ...fields, ...patch });
  };

  it('awal 2, bisa disimpan', async () => {
    expect((await get('/api/admin/settings')).body.autoCloseDays).toBe(2);
    const res = await put({ autoCloseDays: 7 });
    expect(res.status).toBe(200);
    expect(res.body.autoCloseDays).toBe(7);
  });

  it.each([-1, 366, 1.5, null])('menolak %s', async (value) => {
    expect((await put({ autoCloseDays: value })).status).toBe(400);
  });
});
