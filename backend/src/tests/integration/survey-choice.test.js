import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { insertSeedQuestion } from '../../repositories/question.repo.js';
import { api, ORIGIN, resetLimits } from '../helpers/app.js';
import { clearRespondents, db, q } from '../helpers/db.js';
import { resetQuestionsToSeed } from '../helpers/questions.js';
import { registerRespondent } from '../helpers/respondent.js';

const getQuestions = (cookie) => api().get('/api/survey/questions').set('Cookie', cookie);
const putAnswer = (cookie, id, body) =>
  api().put(`/api/survey/answers/${id}`).set('Cookie', cookie).set('Origin', ORIGIN()).send(body);
const submit = (cookie) =>
  api().post('/api/survey/submit').set('Cookie', cookie).set('Origin', ORIGIN()).send();

const CHOICE_WITH_OTHER = {
  code: 'C01',
  order: 11,
  type: 'CHOICE',
  section: 'Bagian Pilihan',
  text: 'Apa yang paling Anda perhatikan saat melihat harga?',
  options: ['Harga akhir', 'Potongan', 'Ongkir', 'Lainnya'],
  otherOption: 4,
};
const CHOICE_PLAIN = {
  code: 'C02',
  order: 12,
  type: 'CHOICE',
  section: 'Bagian Pilihan',
  text: 'Di mana Anda biasa berbelanja?',
  options: ['Marketplace', 'Media sosial'],
};

async function seedChoiceQuestions() {
  await resetQuestionsToSeed();
  await insertSeedQuestion(db(), CHOICE_WITH_OTHER);
  await insertSeedQuestion(db(), CHOICE_PLAIN);
}

async function idsByCode(cookie) {
  const { body } = await getQuestions(cookie);
  return { body, id: Object.fromEntries(body.questions.map((x) => [x.code, x.id])) };
}

beforeAll(seedChoiceQuestions);
afterAll(resetQuestionsToSeed);

beforeEach(async () => {
  resetLimits();
  await clearRespondents();
  await q(
    `UPDATE settings SET survey_open = true, randomize_question_order = false,
       pagination_mode = 'SECTION', questions_per_page = 10 WHERE id = 1`,
  );
});

describe('Survei: soal pilihan ganda + opsi lain (PRD v1.9)', () => {
  it('GET mengirim jenis, bagian, opsi, opsi lain, dan pengaturan halaman', async () => {
    const { cookie } = await registerRespondent();
    const { body } = await idsByCode(cookie);
    expect(body.pagination).toEqual({ mode: 'SECTION', perPage: 10 });
    const c01 = body.questions.find((x) => x.code === 'C01');
    expect(c01).toMatchObject({
      type: 'CHOICE',
      section: 'Bagian Pilihan',
      options: CHOICE_WITH_OTHER.options,
      otherOption: 4,
      labels: null,
      number: 11,
      total: 12,
    });
    const likert = body.questions.find((x) => x.code === 'Q01');
    expect(likert).toMatchObject({ type: 'LIKERT', options: null, otherOption: null });
  });

  it('autosave per jenis: nilai di luar opsi 400, isian lain hanya untuk opsi lain', async () => {
    const { cookie } = await registerRespondent();
    const { id } = await idsByCode(cookie);

    const outOfRange = await putAnswer(cookie, id.C02, { value: 3 });
    expect(outOfRange.status).toBe(400);
    expect(outOfRange.body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: { field: 'value' },
    });

    const textOnPlain = await putAnswer(cookie, id.C01, { value: 2, otherText: 'x' });
    expect(textOnPlain.status).toBe(400);
    expect(textOnPlain.body.error.details).toEqual({ field: 'otherText' });
    const textOnLikert = await putAnswer(cookie, id.Q01, { value: 4, otherText: 'x' });
    expect(textOnLikert.status).toBe(400);

    const tooLong = await putAnswer(cookie, id.C01, { value: 4, otherText: 'a'.repeat(201) });
    expect(tooLong.status).toBe(400);

    const other = await putAnswer(cookie, id.C01, { value: 4, otherText: '  Cicilan  ' });
    expect(other.status).toBe(200);
    expect(other.body.answer).toMatchObject({ value: 4, otherText: 'Cicilan' });

    // Pindah ke opsi biasa menghapus isian lain.
    const switched = await putAnswer(cookie, id.C01, { value: 1 });
    expect(switched.body.answer).toMatchObject({ value: 1, otherText: null });
    const { body } = await getQuestions(cookie);
    expect(body.answers[id.C01]).toEqual({ value: 1, otherText: null });
  });

  it('opsi lain tanpa isian: autosave boleh, submit → 422 INCOMPLETE_SURVEY; lengkap → 200', async () => {
    const { cookie } = await registerRespondent();
    const { body, id } = await idsByCode(cookie);
    for (const question of body.questions) {
      const value = question.type === 'CHOICE' ? 1 : 4;
      await putAnswer(cookie, question.id, { value });
    }
    const blank = await putAnswer(cookie, id.C01, { value: 4, otherText: '   ' });
    expect(blank.status).toBe(200);
    expect(blank.body.answer.otherText).toBeNull();

    const progress = (await getQuestions(cookie)).body.progress;
    expect(progress).toEqual({ answeredCount: 11, totalQuestions: 12 });

    const incomplete = await submit(cookie);
    expect(incomplete.status).toBe(422);
    expect(incomplete.body.error).toMatchObject({
      code: 'INCOMPLETE_SURVEY',
      details: { missingQuestionIds: [id.C01], missingCount: 1 },
    });

    await putAnswer(cookie, id.C01, { value: 4, otherText: 'Cicilan 0%' });
    const ok = await submit(cookie);
    expect(ok.status).toBe(200);
    expect(ok.body.attentionPassed).toBe(true);
  });
});
