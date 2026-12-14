import { readdir } from 'node:fs/promises';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { getEnv } from '../../config/env.js';
import { resetImportTokenStoreForTest } from '../../lib/excel/import-token.js';
import { insertSeedQuestion } from '../../repositories/question.repo.js';
import { api, ensureAdmin, ORIGIN, resetLimits } from '../helpers/app.js';
import { clearRespondents, db, q } from '../helpers/db.js';
import { pngBuffer } from '../helpers/products.js';
import { resetQuestionsToSeed } from '../helpers/questions.js';
import { registerRespondent } from '../helpers/respondent.js';

let admin;
let png;

const asAdmin = (req) => req.set('Cookie', admin.cookie).set('Origin', ORIGIN());
const upload = (id, buffer, name = 'gambar.png') =>
  asAdmin(api().post(`/api/admin/questions/${id}/image`)).attach('file', buffer, name);
const removeImage = (id) => asAdmin(api().delete(`/api/admin/questions/${id}/image`));
const updateQuestion = (id, body) => asAdmin(api().put(`/api/admin/questions/${id}`)).send(body);

function bulkPreview(files) {
  let req = asAdmin(api().post('/api/admin/questions/images/preview'));
  for (const [name, buffer] of files) req = req.attach('files', buffer, name);
  return req;
}
const bulkCommit = (importToken, overwriteExisting = false) =>
  asAdmin(api().post('/api/admin/questions/images/commit')).send({
    importToken,
    overwriteExisting,
  });

const uploadNames = async () => readdir(getEnv().UPLOAD_DIR).catch(() => []);
const fileName = (url) => url.split('/').pop();

async function current(code) {
  const { rows } = await q(
    `SELECT id, version, image_url, image_alt FROM questions
      WHERE code = $1 AND is_current = true AND deleted_at IS NULL`,
    [code],
  );
  return rows[0];
}

/** Satu responden menjawab soal ini, sehingga perubahan stimulus wajib membuat versi baru. */
async function answer(questionId) {
  await registerRespondent();
  const { rows } = await q('SELECT id FROM respondents ORDER BY seq DESC LIMIT 1');
  const { id } = rows[0];
  await q(
    `INSERT INTO answers (respondent_id, question_id, value, question_text_snap)
     VALUES ($1, $2, 3, 'snap')`,
    [id, questionId],
  );
}

const LIKERT_BODY = { text: 'Q01 diubah', order: 1, labels: { 1: 'STS', 6: 'SS' } };

beforeAll(async () => {
  admin = await ensureAdmin('admin-qimage@survei.test');
  png = await pngBuffer({ width: 40, height: 30 });
});
beforeEach(async () => {
  resetLimits();
  resetImportTokenStoreForTest();
  await resetQuestionsToSeed();
  await q('UPDATE settings SET survey_open = true, randomize_question_order = false WHERE id = 1');
});
afterAll(async () => {
  await clearRespondents();
  await resetQuestionsToSeed();
});

describe('Gambar soal: unggah & hapus (FR-A-19a)', () => {
  it('soal tanpa jawaban: dipasang di tempat; ganti gambar menghapus file lama', async () => {
    const q01 = await current('Q01');
    const first = await upload(q01.id, png);
    expect(first.status).toBe(200);
    expect(first.body.versioned).toBe(false);
    expect(first.body.question.id).toBe(q01.id);
    expect(first.body.question.imageUrl).toMatch(/^\/uploads\/[a-f0-9]+\.webp$/);
    expect(await uploadNames()).toContain(fileName(first.body.question.imageUrl));

    const second = await upload(q01.id, png);
    expect(second.body.question.imageUrl).not.toBe(first.body.question.imageUrl);
    const names = await uploadNames();
    expect(names).toContain(fileName(second.body.question.imageUrl));
    expect(names).not.toContain(fileName(first.body.question.imageUrl));

    const removed = await removeImage(q01.id);
    expect(removed.status).toBe(200);
    expect(removed.body.question.imageUrl).toBeNull();
    expect(await uploadNames()).not.toContain(fileName(second.body.question.imageUrl));
  });

  it('soal berjawaban: gambar baru = versi baru; versi lama & jawabannya tidak berubah', async () => {
    const q01 = await current('Q01');
    await answer(q01.id);
    const res = await upload(q01.id, png);
    expect(res.status).toBe(200);
    expect(res.body.versioned).toBe(true);
    expect(res.body.question.version).toBe(2);
    expect(res.body.question.id).not.toBe(q01.id);

    const { rows } = await q('SELECT is_current, image_url FROM questions WHERE id = $1', [q01.id]);
    expect(rows[0]).toEqual({ is_current: false, image_url: null });
    const { rows: ans } = await q('SELECT count(*)::int AS n FROM answers WHERE question_id = $1', [
      q01.id,
    ]);
    expect(ans[0].n).toBe(1);
  });

  it('hapus gambar pada soal berjawaban = versi baru; file tetap ada untuk versi lama', async () => {
    const q01 = await current('Q01');
    const { body } = await upload(q01.id, png);
    await answer(body.question.id);
    const res = await removeImage(body.question.id);
    expect(res.body.versioned).toBe(true);
    expect(res.body.question.imageUrl).toBeNull();
    expect(await uploadNames()).toContain(fileName(body.question.imageUrl));
  });

  it('versi baru karena teks berubah membawa gambar & teks alternatif; alt saja = di tempat', async () => {
    const q01 = await current('Q01');
    const { body } = await upload(q01.id, png);
    const altOnly = await updateQuestion(q01.id, {
      text: 'Teks soal Q01',
      order: 1,
      imageAlt: '  Foto etalase toko  ',
    });
    expect(altOnly.status).toBe(200);
    expect(altOnly.body.versioned).toBe(false);
    expect(altOnly.body.question.imageAlt).toBe('Foto etalase toko');

    await answer(q01.id);
    const versioned = await updateQuestion(q01.id, LIKERT_BODY);
    expect(versioned.body.versioned).toBe(true);
    expect(versioned.body.question.imageUrl).toBe(body.question.imageUrl);
    expect(versioned.body.question.imageAlt).toBe('Foto etalase toko');

    // File dipakai dua versi: melepas dari versi baru tidak menghapus file.
    await answer(versioned.body.question.id);
    await removeImage(versioned.body.question.id);
    expect(await uploadNames()).toContain(fileName(body.question.imageUrl));
  });

  it('menolak bukan gambar (400), terlalu besar (413), soal tidak ada (404)', async () => {
    const q01 = await current('Q01');
    const fake = await upload(q01.id, Buffer.from('bukan gambar sama sekali'), 'x.png');
    expect(fake.status).toBe(400);
    expect(fake.body.error.code).toBe('VALIDATION_ERROR');
    const big = await upload(q01.id, Buffer.alloc(2 * 1024 * 1024 + 1), 'besar.png');
    expect(big.status).toBe(413);
    const missing = await upload('00000000-0000-4000-8000-000000000000', png);
    expect(missing.status).toBe(404);
    expect((await current('Q01')).image_url).toBeNull();
  });

  it('teks alternatif > 200 karakter ditolak', async () => {
    const q01 = await current('Q01');
    const res = await updateQuestion(q01.id, {
      text: 'Teks soal Q01',
      order: 1,
      imageAlt: 'a'.repeat(201),
    });
    expect(res.status).toBe(400);
  });
});

describe('Gambar soal di survei responden (FR-S-12)', () => {
  it('GET soal mengirim imageUrl & imageAlt; soal tanpa gambar = null', async () => {
    const q01 = await current('Q01');
    await upload(q01.id, png);
    await q("UPDATE questions SET image_alt = 'Foto rak' WHERE id = $1", [q01.id]);
    const { cookie } = await registerRespondent();
    const { body } = await api().get('/api/survey/questions').set('Cookie', cookie);
    const byCode = Object.fromEntries(body.questions.map((x) => [x.code, x]));
    expect(byCode.Q01.imageUrl).toMatch(/^\/uploads\//);
    expect(byCode.Q01.imageAlt).toBe('Foto rak');
    expect(byCode.Q02.imageUrl).toBeNull();
    expect(byCode.Q02.imageAlt).toBeNull();
  });
});

describe('Unggah gambar soal massal (FR-A-19b)', () => {
  it('pratinjau: cocok per kode (tanpa beda huruf besar), kode tidak ada, ganda, invalid', async () => {
    const res = await bulkPreview([
      ['q01.png', png],
      ['Q02.png', png],
      ['Q02.jpg', png],
      ['ZZ99.png', png],
      ['Q03.png', Buffer.from('rusak')],
    ]);
    expect(res.status).toBe(200);
    expect(res.body.summary).toEqual({
      total: 5,
      matched: 2,
      noMatch: 1,
      invalid: 2,
      alreadyHasImage: 0,
    });
    const status = Object.fromEntries(res.body.items.map((i) => [i.originalName, i.status]));
    expect(status).toEqual({
      'q01.png': 'matched',
      'Q02.png': 'matched',
      'Q02.jpg': 'invalid',
      'ZZ99.png': 'no_match',
      'Q03.png': 'invalid',
    });
    expect((await current('Q01')).image_url).toBeNull();

    const file = res.body.items.find((i) => i.originalName === 'q01.png');
    const preview = await api()
      .get('/api/admin/questions/images/file')
      .query({ token: res.body.importToken, name: file.tempFileName })
      .set('Cookie', admin.cookie);
    expect(preview.status).toBe(200);
    expect(preview.headers['content-type']).toBe('image/webp');
  });

  it('commit: tanpa timpa melewati soal bergambar; soal berjawaban mendapat versi baru', async () => {
    const q01 = await current('Q01');
    const q02 = await current('Q02');
    const { body: had } = await upload(q01.id, png);
    await answer(q02.id);

    const prev = await bulkPreview([
      ['Q01.png', png],
      ['Q02.png', png],
    ]);
    expect(prev.body.summary.alreadyHasImage).toBe(1);
    const res = await bulkCommit(prev.body.importToken);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      savedCount: 1,
      versionedCount: 1,
      skippedExisting: 1,
      overwrittenCount: 0,
    });
    expect((await current('Q01')).image_url).toBe(had.question.imageUrl);
    const newQ02 = await current('Q02');
    expect(newQ02.version).toBe(2);
    expect(newQ02.image_url).toMatch(/^\/uploads\//);

    const again = await bulkCommit(prev.body.importToken);
    expect(again.status).toBe(400);
    expect(again.body.error.code).toBe('INVALID_TOKEN');
  });

  it('commit dengan timpa mengganti gambar dan menghapus file lama yang tak terpakai', async () => {
    const q01 = await current('Q01');
    const { body: had } = await upload(q01.id, png);
    const prev = await bulkPreview([['Q01.png', png]]);
    const res = await bulkCommit(prev.body.importToken, true);
    expect(res.body).toMatchObject({ savedCount: 1, overwrittenCount: 1, versionedCount: 0 });
    const now = await current('Q01');
    expect(now.image_url).not.toBe(had.question.imageUrl);
    expect(await uploadNames()).not.toContain(fileName(had.question.imageUrl));
  });

  it('soal yang dihapus setelah pratinjau dilewati saat commit', async () => {
    await insertSeedQuestion(db(), { code: 'QIMG', order: 50, text: 'Soal bergambar' });
    const prev = await bulkPreview([['QIMG.png', png]]);
    await q("UPDATE questions SET deleted_at = now(), is_current = false WHERE code = 'QIMG'");
    const res = await bulkCommit(prev.body.importToken);
    expect(res.body.savedCount).toBe(0);
  });
});
