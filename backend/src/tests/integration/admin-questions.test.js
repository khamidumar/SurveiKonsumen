import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { api, ensureAdmin, ORIGIN } from '../helpers/app.js';
import { insertRespondent, q } from '../helpers/db.js';
import { resetQuestionsToSeed } from '../helpers/questions.js';

let admin;
const send = (method, path, body) =>
  api()[method](path).set('Cookie', admin.cookie).set('Origin', ORIGIN()).send(body);
const BASE = {
  order: 100,
  isReverseCoded: false,
  isAttentionCheck: false,
  isActive: true,
  expectedValue: null,
};

async function lastAudit(action) {
  const { rows } = await q(
    'SELECT actor, detail FROM audit_logs WHERE action = $1 ORDER BY id DESC LIMIT 1',
    [action],
  );
  return rows[0];
}

beforeAll(async () => {
  admin = await ensureAdmin('admin-questions@survei.test');
});
beforeEach(resetQuestionsToSeed);
afterAll(resetQuestionsToSeed);

describe('Admin soal', () => {
  it('buat, daftar, ubah di tempat, urutkan, soft delete (+ audit)', async () => {
    const c1 = await send('post', '/api/admin/questions', {
      ...BASE,
      code: 'TQ1',
      text: 'Soal tes 1',
    });
    expect(c1.status).toBe(201);
    expect(c1.body.question).toMatchObject({
      code: 'TQ1',
      version: 1,
      isCurrent: true,
      order: 100,
    });
    const c2 = await send('post', '/api/admin/questions', {
      ...BASE,
      code: 'TQ2',
      text: 'Soal tes 2',
      order: 101,
    });
    expect((await lastAudit('ADMIN_CREATE_QUESTION')).detail).toEqual({
      questionId: c2.body.question.id,
      code: 'TQ2',
    });

    const list = await api().get('/api/admin/questions').set('Cookie', admin.cookie);
    expect(list.status).toBe(200);
    expect(list.body.questions).toHaveLength(12);
    expect(list.body.questions.find((x) => x.code === 'TQ1')).toMatchObject({ answerCount: 0 });
    expect(list.body.activeRespondentCount).toBe(0);

    const up = await send('put', `/api/admin/questions/${c1.body.question.id}`, {
      ...BASE,
      text: 'Soal tes 1 diubah',
    });
    expect(up.status).toBe(200);
    expect(up.body.versioned).toBe(false);
    expect(up.body.question.text).toBe('Soal tes 1 diubah');

    const ids = list.body.questions.map((x) => x.id).reverse();
    const ro = await send('post', '/api/admin/questions/reorder', { orderedIds: ids });
    expect(ro.status).toBe(200);
    const { rows } = await q('SELECT id, sort_order FROM questions WHERE id = ANY($1::uuid[])', [
      ids,
    ]);
    const orderOf = Object.fromEntries(rows.map((r) => [r.id, r.sort_order]));
    expect(ids.map((id) => orderOf[id])).toEqual(ids.map((_, i) => i + 1));

    const del = await send('delete', `/api/admin/questions/${c2.body.question.id}`);
    expect(del.status).toBe(200);
    const { rows: gone } = await q(
      'SELECT deleted_at, is_current, is_active FROM questions WHERE id = $1',
      [c2.body.question.id],
    );
    expect(gone[0].deleted_at).not.toBeNull();
    expect(gone[0]).toMatchObject({ is_current: false, is_active: false });
    expect((await send('delete', `/api/admin/questions/${c2.body.question.id}`)).status).toBe(404);
  });

  it('teks soal berjawaban berubah → versi baru; versi lama dan jawaban historis utuh', async () => {
    const c = await send('post', '/api/admin/questions', {
      ...BASE,
      code: 'TQV',
      text: 'Teks asli',
      labels: { 1: 'A', 6: 'B' },
    });
    const qId = c.body.question.id;
    const r = await insertRespondent();
    await q(
      `INSERT INTO answers (respondent_id, question_id, value, question_text_snap) VALUES ($1, $2, 4, 'Teks asli')`,
      [r.id, qId],
    );

    const up = await send('put', `/api/admin/questions/${qId}`, {
      ...BASE,
      text: 'Teks baru versi 2',
      order: 200,
    });
    expect(up.status).toBe(200);
    expect(up.body.versioned).toBe(true);
    expect(up.body.question).toMatchObject({
      version: 2,
      isCurrent: true,
      text: 'Teks baru versi 2',
    });
    expect(up.body.question.labels).toEqual({ 1: 'A', 6: 'B' });
    expect(up.body.question.id).not.toBe(qId);

    const { rows: old } = await q(
      'SELECT is_current, is_active, text FROM questions WHERE id = $1',
      [qId],
    );
    expect(old[0]).toEqual({ is_current: false, is_active: false, text: 'Teks asli' });
    const { rows: ans } = await q(
      'SELECT value, question_text_snap FROM answers WHERE question_id = $1',
      [qId],
    );
    expect(ans[0]).toEqual({ value: 4, question_text_snap: 'Teks asli' });
    expect((await lastAudit('ADMIN_UPDATE_QUESTION_VERSIONED')).detail).toMatchObject({
      questionId: qId,
      oldVersion: 1,
      newVersion: 2,
    });

    // Versi lama tidak bisa diedit lagi; perubahan non-teks pada soal berjawaban tidak membuat versi.
    expect((await send('put', `/api/admin/questions/${qId}`, { ...BASE, text: 'x' })).status).toBe(
      404,
    );
  });

  describe('soal pilihan ganda (PRD v1.9)', () => {
    const CHOICE = {
      ...BASE,
      type: 'CHOICE',
      section: 'Bagian Uji',
      text: 'Apa yang paling Anda perhatikan?',
      options: ['Harga', 'Ulasan', 'Lainnya'],
      otherOption: 3,
    };

    it('buat soal pilihan: opsi + opsi lain tersimpan, label Likert dibuang', async () => {
      const c = await send('post', '/api/admin/questions', {
        ...CHOICE,
        code: 'TC1',
        labels: { 1: 'x' },
      });
      expect(c.status).toBe(201);
      expect(c.body.question).toMatchObject({
        type: 'CHOICE',
        section: 'Bagian Uji',
        options: ['Harga', 'Ulasan', 'Lainnya'],
        otherOption: 3,
      });
      const { rows } = await q('SELECT labels FROM questions WHERE id = $1', [c.body.question.id]);
      expect(rows[0].labels).toBeNull();
    });

    it('validasi: pilihan tanpa opsi, opsi lain di luar jumlah opsi, attention check pada pilihan → 400', async () => {
      for (const bad of [
        { options: null },
        { options: ['Satu'] },
        { otherOption: 4 },
        { isAttentionCheck: true, expectedValue: 1 },
        { isReverseCoded: true },
      ]) {
        const res = await send('post', '/api/admin/questions', { ...CHOICE, code: 'TCX', ...bad });
        expect(res.status, JSON.stringify(bad)).toBe(400);
      }
      const likertWithOptions = await send('post', '/api/admin/questions', {
        ...BASE,
        code: 'TCY',
        text: 'Likert',
        options: ['a', 'b'],
      });
      expect(likertWithOptions.status).toBe(400);
    });

    it('soal berjawaban: opsi atau jenis berubah → versi baru; ubah bagian saja → di tempat', async () => {
      const c = await send('post', '/api/admin/questions', { ...CHOICE, code: 'TCV' });
      const qId = c.body.question.id;
      const r = await insertRespondent();
      await q(
        `INSERT INTO answers (respondent_id, question_id, value, other_text, question_text_snap)
         VALUES ($1, $2, 3, 'Ongkir', $3)`,
        [r.id, qId, CHOICE.text],
      );

      const sectionOnly = await send('put', `/api/admin/questions/${qId}`, {
        ...CHOICE,
        section: 'Bagian Baru',
      });
      expect(sectionOnly.body).toMatchObject({ versioned: false, question: { id: qId } });

      const changed = await send('put', `/api/admin/questions/${qId}`, {
        ...CHOICE,
        section: 'Bagian Baru',
        options: ['Harga', 'Ulasan', 'Pengiriman', 'Lainnya'],
        otherOption: 4,
      });
      expect(changed.status).toBe(200);
      expect(changed.body.versioned).toBe(true);
      expect(changed.body.question).toMatchObject({ version: 2, otherOption: 4 });
      const { rows } = await q(
        'SELECT q.options, a.value, a.other_text FROM answers a JOIN questions q ON q.id = a.question_id WHERE a.question_id = $1',
        [qId],
      );
      expect(rows[0]).toEqual({
        options: ['Harga', 'Ulasan', 'Lainnya'],
        value: 3,
        other_text: 'Ongkir',
      });

      const toLikert = await send('put', `/api/admin/questions/${changed.body.question.id}`, {
        ...BASE,
        text: CHOICE.text,
      });
      expect(toLikert.body.versioned).toBe(false); // versi 2 belum berjawaban
    });
  });

  it('kode bentrok → 409; attention check wajib expectedValue; expectedValue dibuang bila bukan attention check', async () => {
    expect(
      (await send('post', '/api/admin/questions', { ...BASE, code: 'Q01', text: 'Duplikat' }))
        .status,
    ).toBe(409);

    const noExpected = await send('post', '/api/admin/questions', {
      ...BASE,
      code: 'TQA',
      text: 'Cek',
      isAttentionCheck: true,
    });
    expect(noExpected.status).toBe(400);
    expect(noExpected.body.error.details.expectedValue).toBeDefined();

    const dropped = await send('post', '/api/admin/questions', {
      ...BASE,
      code: 'TQB',
      text: 'Bukan cek',
      expectedValue: 3,
    });
    expect(dropped.body.question.expectedValue).toBeNull();
  });

  it('reorder: duplikat → 400, ID tak dikenal/bukan UUID → 404; PUT id bukan UUID → 404', async () => {
    const { rows } = await q('SELECT id FROM questions LIMIT 2');
    const dup = await send('post', '/api/admin/questions/reorder', {
      orderedIds: [rows[0].id, rows[0].id],
    });
    expect(dup.status).toBe(400);
    const unknown = await send('post', '/api/admin/questions/reorder', {
      orderedIds: [rows[0].id, '00000000-0000-4000-8000-000000000000'],
    });
    expect(unknown.status).toBe(404);
    expect(
      (await send('post', '/api/admin/questions/reorder', { orderedIds: ['abc'] })).status,
    ).toBe(404);
    expect((await send('put', '/api/admin/questions/abc', { ...BASE, text: 'x' })).status).toBe(
      404,
    );
  });

  it('activeRespondentCount menghitung SURVEYING asli saja (v1.29)', async () => {
    await insertRespondent({ status: 'SURVEYING' });
    await insertRespondent({ status: 'SHOPPING' });
    await insertRespondent({ status: 'COMPLETED' });
    await insertRespondent({ status: 'SURVEYING', is_preview: true });
    const list = await api().get('/api/admin/questions').set('Cookie', admin.cookie);
    expect(list.body.activeRespondentCount).toBe(1);
  });
});

describe('Admin soal: hapus soal berversi', () => {
  async function versionedQuestion(code) {
    const created = await send('post', '/api/admin/questions', { ...BASE, code, text: 'Versi 1' });
    const v1 = created.body.question.id;
    const respondent = await insertRespondent();
    await q(
      `INSERT INTO answers (respondent_id, question_id, value, question_text_snap)
       VALUES ($1, $2, 3, 'Versi 1')`,
      [respondent.id, v1],
    );
    const updated = await send('put', `/api/admin/questions/${v1}`, { ...BASE, text: 'Versi 2' });
    expect(updated.body.versioned).toBe(true);
    return { v1, v2: updated.body.question.id };
  }

  it('menghapus versi current ikut menghapus versi lamanya; jawaban tetap ada', async () => {
    const { v1, v2 } = await versionedQuestion('TQDEL');
    expect((await send('delete', `/api/admin/questions/${v2}`)).status).toBe(200);

    const { rows } = await q(
      `SELECT version, deleted_at IS NOT NULL AS deleted FROM questions
        WHERE code = 'TQDEL' ORDER BY version`,
    );
    expect(rows).toEqual([
      { version: 1, deleted: true },
      { version: 2, deleted: true },
    ]);
    const answers = await q('SELECT count(*)::int AS n FROM answers WHERE question_id = $1', [v1]);
    expect(answers.rows[0].n).toBe(1);
  });

  it('id versi lama tidak bisa dipakai untuk menghapus', async () => {
    const { v1 } = await versionedQuestion('TQOLD');
    expect((await send('delete', `/api/admin/questions/${v1}`)).status).toBe(404);
  });
});

describe('Admin soal: kode yang pernah dihapus', () => {
  it('bisa dipakai lagi lewat form, sebagai versi berikutnya', async () => {
    const first = await send('post', '/api/admin/questions', {
      ...BASE,
      code: 'TQRE',
      text: 'Lama',
    });
    expect(first.status).toBe(201);
    expect((await send('delete', `/api/admin/questions/${first.body.question.id}`)).status).toBe(
      200,
    );

    const again = await send('post', '/api/admin/questions', {
      ...BASE,
      code: 'TQRE',
      text: 'Baru',
    });
    expect(again.status).toBe(201);
    expect(again.body.question).toMatchObject({ code: 'TQRE', version: 2, isCurrent: true });
  });
});
