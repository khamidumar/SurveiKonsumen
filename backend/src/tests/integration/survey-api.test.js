import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { listByRespondent } from '../../repositories/behavior-event.repo.js';
import { api, ORIGIN, resetLimits } from '../helpers/app.js';
import { clearRespondents, db, q } from '../helpers/db.js';
import { resetQuestionsToSeed } from '../helpers/questions.js';
import { registerRespondent } from '../helpers/respondent.js';

const getQuestions = (cookie) => api().get('/api/survey/questions').set('Cookie', cookie);
const putAnswer = (cookie, id, body) =>
  api().put(`/api/survey/answers/${id}`).set('Cookie', cookie).set('Origin', ORIGIN()).send(body);
const submit = (cookie) =>
  api().post('/api/survey/submit').set('Cookie', cookie).set('Origin', ORIGIN()).send();

async function newRespondent(extra) {
  const { cookie, body } = await registerRespondent();
  if (extra) {
    const keys = Object.keys(extra);
    const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(', ');
    await q(`UPDATE respondents SET ${sets} WHERE id = $1`, [
      body.respondent.id,
      ...Object.values(extra),
    ]);
  }
  return { cookie, id: body.respondent.id };
}

async function answerAll(cookie, value) {
  const { body } = await getQuestions(cookie);
  for (const question of body.questions) await putAnswer(cookie, question.id, { value });
  return body.questions;
}

beforeAll(resetQuestionsToSeed);
afterAll(resetQuestionsToSeed);

beforeEach(async () => {
  resetLimits();
  await clearRespondents();
  await q(
    'UPDATE settings SET survey_open = true, saldo_awal = 500000, randomize_question_order = false WHERE id = 1',
  );
});

describe('Survey API', () => {
  it('GET menolak tanpa sesi (401) dan status selain SURVEYING (403 + nextRoute)', async () => {
    expect((await api().get('/api/survey/questions')).status).toBe(401);
    const shopping = await newRespondent({ status: 'SHOPPING' });
    const res = await getQuestions(shopping.cookie);
    expect(res.status).toBe(403);
    expect(res.body.error).toMatchObject({
      code: 'FORBIDDEN_STAGE',
      details: { nextRoute: '/belanja' },
    });
  });

  it('GET mengembalikan soal aktif terurut, jawaban, progres; menyimpan questionOrder', async () => {
    const r = await newRespondent();
    const res = await getQuestions(r.cookie);
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body.questions.map((x) => x.code)).toEqual([
      'Q01',
      'Q02',
      'Q03',
      'Q04',
      'Q05',
      'Q06',
      'Q07',
      'Q08',
      'Q09',
      'Q10',
    ]);
    expect(res.body.questions[0]).toMatchObject({ number: 1, total: 10 });
    expect(res.body.questions[0].labels).toEqual({ 1: 'Sangat tidak setuju', 6: 'Sangat setuju' });
    expect(res.body.progress).toEqual({ answeredCount: 0, totalQuestions: 10 });
    const { rows } = await q(
      'SELECT question_order, survey_started_at FROM respondents WHERE id = $1',
      [r.id],
    );
    expect(rows[0].question_order).toEqual(res.body.questions.map((x) => x.id));
    expect(rows[0].survey_started_at).not.toBeNull();
  });

  it('PUT autosave idempoten, snapshot teks, menolak nilai di luar 1–6 dan soal tak dikenal', async () => {
    const r = await newRespondent();
    const [first] = (await getQuestions(r.cookie)).body.questions;

    for (const value of [0, 7, 3.5, '4']) {
      const bad = await putAnswer(r.cookie, first.id, { value });
      expect(bad.status).toBe(400);
      expect(bad.body.error.message).toBe('Nilai jawaban harus bilangan bulat 1 sampai 6.');
    }
    expect((await putAnswer(r.cookie, first.id, { value: 3 })).status).toBe(200);
    const ok = await putAnswer(r.cookie, first.id, { value: 5 });
    expect(ok.body).toMatchObject({ ok: true, answer: { questionId: first.id, value: 5 } });

    const { rows } = await q(
      'SELECT value, question_text_snap FROM answers WHERE respondent_id = $1',
      [r.id],
    );
    expect(rows).toEqual([{ value: 5, question_text_snap: first.text }]);

    expect((await putAnswer(r.cookie, 'bukan-uuid', { value: 3 })).status).toBe(404);
    expect(
      (await putAnswer(r.cookie, '00000000-0000-4000-8000-000000000000', { value: 3 })).status,
    ).toBe(404);
  });

  it('autosave mencatat last_active_at paling sering sekali per menit (hemat commit)', async () => {
    const { cookie, id } = await newRespondent();
    const [question] = (await getQuestions(cookie)).body.questions;
    const lastActive = async () =>
      (await q('SELECT last_active_at FROM respondents WHERE id = $1', [id])).rows[0]
        .last_active_at;

    await q("UPDATE respondents SET last_active_at = now() - interval '2 minutes' WHERE id = $1", [
      id,
    ]);
    const stale = await lastActive();
    expect((await putAnswer(cookie, question.id, { value: 2 })).status).toBe(200);
    // Pembaruan dikirim tanpa ditunggu; beri waktu sampai tersimpan.
    await expect.poll(lastActive).not.toEqual(stale);
    const fresh = await lastActive();
    expect((await putAnswer(cookie, question.id, { value: 3 })).status).toBe(200);
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
    expect(await lastActive()).toEqual(fresh);
  });

  it('PUT tanpa Origin yang benar ditolak 403', async () => {
    const r = await newRespondent();
    const [first] = (await getQuestions(r.cookie)).body.questions;
    const res = await api()
      .put(`/api/survey/answers/${first.id}`)
      .set('Cookie', r.cookie)
      .set('Origin', 'https://evil.example')
      .send({ value: 3 });
    expect(res.status).toBe(403);
  });

  it('submit belum lengkap → 422 INCOMPLETE_SURVEY + missingQuestionIds, lalu sukses saat lengkap', async () => {
    const r = await newRespondent();
    const questions = (await getQuestions(r.cookie)).body.questions;
    await putAnswer(r.cookie, questions[0].id, { value: 4 });

    const incomplete = await submit(r.cookie);
    expect(incomplete.status).toBe(422);
    expect(incomplete.body.error.code).toBe('INCOMPLETE_SURVEY');
    expect(incomplete.body.error.details.missingCount).toBe(questions.length - 1);
    expect(incomplete.body.error.details.missingQuestionIds).toEqual(
      questions.slice(1).map((x) => x.id),
    );

    await answerAll(r.cookie, 4);
    await q('UPDATE settings SET saldo_awal = 750000 WHERE id = 1');
    const ok = await submit(r.cookie);
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ ok: true, nextRoute: '/belanja', attentionPassed: true });

    const { rows } = await q(
      'SELECT status, saldo_awal, survey_done_at, attention_passed FROM respondents WHERE id = $1',
      [r.id],
    );
    expect(rows[0]).toMatchObject({
      status: 'SHOPPING',
      saldo_awal: 750000,
      attention_passed: true,
    });
    expect(rows[0].survey_done_at).not.toBeNull();

    const types = (await listByRespondent(db(), r.id)).map((e) => `${e.type}:${e.meta.stage}`);
    expect(types).toEqual([
      'STAGE_ENTER:SURVEYING',
      'STAGE_COMPLETE:SURVEYING',
      'STAGE_ENTER:SHOPPING',
    ]);

    // Sesudah SHOPPING: survei tidak bisa diubah lagi.
    expect((await putAnswer(r.cookie, questions[0].id, { value: 1 })).status).toBe(403);
    expect((await submit(r.cookie)).status).toBe(403);
  });

  it('attention check gagal bila jawaban ≠ expectedValue (data mentah tetap)', async () => {
    const r = await newRespondent();
    await answerAll(r.cookie, 3);
    const res = await submit(r.cookie);
    expect(res.body.attentionPassed).toBe(false);
    const { rows } = await q('SELECT attention_passed FROM respondents WHERE id = $1', [r.id]);
    expect(rows[0].attention_passed).toBe(false);
  });

  it('randomizeQuestionOrder: urutan stabil per responden, beda seed beda urutan, attention check tidak di pinggir', async () => {
    await q('UPDATE settings SET randomize_question_order = true WHERE id = 1');
    const orders = [];
    for (const seed of [12345, 999, 4242, 7, 31337]) {
      const r = await newRespondent({ seed });
      const ids1 = (await getQuestions(r.cookie)).body.questions;
      const ids2 = (await getQuestions(r.cookie)).body.questions;
      expect(ids2.map((x) => x.id)).toEqual(ids1.map((x) => x.id));
      const att = ids1.findIndex((x) => x.code === 'Q09');
      expect(att).toBeGreaterThan(0);
      expect(att).toBeLessThan(ids1.length - 1);
      orders.push(ids1.map((x) => x.code).join(','));
    }
    expect(new Set(orders).size).toBeGreaterThan(1);
  });

  it('registrasi memberi seed acak per responden', async () => {
    const a = await newRespondent();
    const b = await newRespondent();
    const { rows } = await q('SELECT seed FROM respondents WHERE id = ANY($1::uuid[])', [
      [a.id, b.id],
    ]);
    expect(rows.every((row) => row.seed > 0)).toBe(true);
    expect(rows[0].seed).not.toBe(rows[1].seed);
  });

  describe('freeze questionOrder saat soal berversi (DECISIONS 2026-12-06)', () => {
    async function frozenFixture() {
      const r = await newRespondent();
      const { rows } = await q(
        `INSERT INTO questions (code, version, text, sort_order) VALUES ('TQFZ1', 1, 'Teks frozen awal', 900)
         RETURNING id`,
      );
      const oldId = rows[0].id;
      await q(
        `UPDATE respondents SET question_order = $2::jsonb, survey_started_at = now() WHERE id = $1`,
        [r.id, JSON.stringify([oldId])],
      );
      return { r, oldId };
    }

    async function makeNewVersion(oldId) {
      await q('UPDATE questions SET is_current = false, is_active = false WHERE id = $1', [oldId]);
      const { rows } = await q(
        `INSERT INTO questions (code, version, text, sort_order) VALUES ('TQFZ1', 2, 'Teks frozen diubah versi 2', 900)
         RETURNING id`,
      );
      return rows[0].id;
    }

    afterAll(async () => {
      await clearRespondents();
      await q(`DELETE FROM questions WHERE code = 'TQFZ1'`);
    });

    it('soal beku yang sudah dijawab tetap dipakai; submit sukses', async () => {
      const { r, oldId } = await frozenFixture();
      await q(
        `INSERT INTO answers (respondent_id, question_id, value, question_text_snap) VALUES ($1, $2, 5, 'Teks frozen awal')`,
        [r.id, oldId],
      );
      await makeNewVersion(oldId);

      const res = await getQuestions(r.cookie);
      expect(res.body.questions.map((x) => x.id)).toEqual([oldId]);
      expect(res.body.questions[0].text).toBe('Teks frozen awal');
      expect(res.body.answers[oldId]).toEqual({ value: 5, otherText: null });
      expect((await submit(r.cookie)).status).toBe(200);
      await clearRespondents();
      await q(`DELETE FROM questions WHERE code = 'TQFZ1'`);
    });

    it('soal beku versi lama yang belum dijawab masih bisa dijawab (tidak macet 404)', async () => {
      const { r, oldId } = await frozenFixture();
      const newId = await makeNewVersion(oldId);
      expect((await putAnswer(r.cookie, oldId, { value: 2 })).status).toBe(200);
      // Responden lain (tanpa urutan beku) tidak boleh menjawab versi lama.
      const other = await newRespondent();
      expect((await putAnswer(other.cookie, oldId, { value: 2 })).status).toBe(404);
      expect((await putAnswer(other.cookie, newId, { value: 2 })).status).toBe(200);
      expect((await submit(r.cookie)).status).toBe(200);
    });
  });
});

describe('Survey API: soal dihapus saat responden mengisi', () => {
  const deleteAllQuestions = () =>
    q('UPDATE questions SET deleted_at = now(), is_active = false, is_current = false');

  afterAll(resetQuestionsToSeed);

  it('semua soal beku terhapus dan ada soal pengganti: responden mendapat soal pengganti', async () => {
    const r = await newRespondent();
    await getQuestions(r.cookie);
    await deleteAllQuestions();
    await q("INSERT INTO questions (code, text, sort_order) VALUES ('QNEW', 'Soal pengganti', 1)");

    const res = await getQuestions(r.cookie);
    expect(res.body.questions.map((x) => x.code)).toEqual(['QNEW']);
    const early = await submit(r.cookie);
    expect(early.status).toBe(422);
    expect(early.body.error.details.missingCount).toBe(1);
    await q("DELETE FROM questions WHERE code = 'QNEW'");
  });

  it('tidak ada satu soal pun: submit ditolak, status tetap SURVEYING', async () => {
    await resetQuestionsToSeed();
    const r = await newRespondent();
    await getQuestions(r.cookie);
    await deleteAllQuestions();

    const res = await submit(r.cookie);
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('INCOMPLETE_SURVEY');
    const { rows } = await q('SELECT status FROM respondents WHERE id = $1', [r.id]);
    expect(rows[0].status).toBe('SURVEYING');
  });
});

describe('Survey API: autosave dan submit yang berpapasan', () => {
  /** Jalankan `start()` selagi transaksi lain memegang perubahan `change` yang belum di-commit. */
  async function duringOpenTransaction(change, start) {
    const client = await db().connect();
    try {
      await client.query('BEGIN');
      await change(client);
      const pending = start().then((res) => res);
      // Beri request waktu sampai selesai atau tertahan di kunci baris responden.
      await Promise.race([
        pending,
        new Promise((resolve) => {
          setTimeout(resolve, 600);
        }),
      ]);
      await client.query('COMMIT');
      return await pending;
    } finally {
      client.release();
    }
  }

  it('autosave yang tiba saat submit sedang commit tidak mengubah jawaban', async () => {
    const r = await newRespondent();
    const [first] = await answerAll(r.cookie, 4);

    const res = await duringOpenTransaction(
      (client) => client.query("UPDATE respondents SET status = 'SHOPPING' WHERE id = $1", [r.id]),
      () => putAnswer(r.cookie, first.id, { value: 1 }),
    );

    expect(res.status).toBe(403);
    expect(res.body.error).toMatchObject({
      code: 'FORBIDDEN_STAGE',
      details: { nextRoute: '/belanja' },
    });
    const { rows } = await q(
      'SELECT value FROM answers WHERE respondent_id = $1 AND question_id = $2',
      [r.id, first.id],
    );
    expect(rows[0].value).toBe(4);
  });

  it('attention_passed dihitung dari jawaban yang benar-benar tersimpan saat submit', async () => {
    const r = await newRespondent();
    await answerAll(r.cookie, 4);

    const res = await duringOpenTransaction(
      async (client) => {
        await client.query('SELECT 1 FROM respondents WHERE id = $1 FOR UPDATE', [r.id]);
        await client.query('UPDATE answers SET value = 3 WHERE respondent_id = $1', [r.id]);
      },
      () => submit(r.cookie),
    );

    expect(res.status).toBe(200);
    expect(res.body.attentionPassed).toBe(false);
    const { rows } = await q('SELECT attention_passed FROM respondents WHERE id = $1', [r.id]);
    expect(rows[0].attention_passed).toBe(false);
  });
});
