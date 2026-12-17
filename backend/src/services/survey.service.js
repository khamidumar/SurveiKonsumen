import { nextRouteForStatus } from '@survei/shared/constants.js';
import { isAnswerComplete } from '@survei/shared/survey-pages.js';

import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import { apiError } from '../lib/api-error.js';
import {
  evaluateAttention,
  initialQuestionOrder,
  resolveQuestionSet,
} from '../lib/question-order.js';
import * as answers from '../repositories/answer.repo.js';
import * as questions from '../repositories/question.repo.js';
import * as respondents from '../repositories/respondent.repo.js';
import * as settingsRepo from '../repositories/setting.repo.js';
import { lockRespondent } from '../repositories/shop.repo.js';
import { recordBehaviorEvent } from './behavior.service.js';

function frozenIdsOf(state) {
  return Array.isArray(state?.questionOrder) && state.questionOrder.length > 0
    ? state.questionOrder
    : null;
}

/** Peta id -> soal: soal aktif + soal beku (versi lama) yang belum dihapus. */
async function loadQuestionMap(db, activeQuestions, frozenIds) {
  const byId = new Map(activeQuestions.map((q) => [q.id, q]));
  if (frozenIds) {
    const missing = frozenIds.filter((id) => !byId.has(id));
    for (const q of await questions.listByIdsNotDeleted(db, missing)) byId.set(q.id, q);
  }
  return byId;
}

/** GET /survey/questions: bekukan urutan pada kunjungan pertama, lalu selalu pakai yang beku. */
export async function getSurvey(respondent) {
  const db = getPool();
  const [setting, activeQuestions, answerByQ, state] = await Promise.all([
    settingsRepo.getSettings(db),
    questions.listActiveCurrent(db),
    answers.mapByRespondent(db, respondent.id),
    respondents.findSurveyState(db, respondent.id),
  ]);

  const frozenIds = frozenIdsOf(state);
  let initialIds = [];
  if (!frozenIds) {
    // COALESCE di DB: bila dua request pertama berbarengan, urutan yang tersimpan lebih dulu menang.
    initialIds = await respondents.freezeQuestionOrder(
      db,
      respondent.id,
      initialQuestionOrder(activeQuestions, {
        randomize: setting.randomizeQuestionOrder,
        seed: state.seed,
      }),
    );
  } else if (!state.surveyStartedAt) {
    await respondents.markSurveyStarted(db, respondent.id);
  }

  const byId = await loadQuestionMap(db, activeQuestions, frozenIds);
  const ids = resolveQuestionSet({ frozenIds, initialIds, activeQuestions, byId });

  const ordered = ids.map((id) => byId.get(id));
  const answersObj = {};
  for (const [qid, answer] of answerByQ) answersObj[qid] = answer;
  const answeredCount = ordered.filter((q) => isAnswerComplete(q, answerByQ.get(q.id))).length;

  return {
    questions: ordered.map((q, index) => toSurveyQuestion(q, index, ordered.length)),
    answers: answersObj,
    progress: { answeredCount, totalQuestions: ordered.length },
    pagination: { mode: setting.paginationMode, perPage: setting.questionsPerPage },
  };
}

function toSurveyQuestion(q, index, total) {
  const isChoice = q.type === 'CHOICE';
  return {
    id: q.id,
    code: q.code,
    type: q.type,
    section: q.section,
    text: q.text,
    number: index + 1,
    total,
    labels: isChoice ? null : q.labels,
    options: isChoice ? q.options : null,
    otherOption: isChoice ? q.otherOption : null,
    imageUrl: q.imageUrl ?? null,
    imageAlt: q.imageUrl ? (q.imageAlt ?? null) : null,
  };
}

/**
 * Nilai jawaban sesuai jenis soal: Likert 1–6, pilihan ganda 1..jumlah opsi.
 * `otherText` hanya untuk opsi "lain"; memilih opsi lain menghapus isian sebelumnya.
 */
function normalizeAnswer(question, { value, otherText }) {
  if (question.type === 'CHOICE') {
    const count = Array.isArray(question.options) ? question.options.length : 0;
    if (value > count) {
      throw apiError('VALIDATION_ERROR', 'Pilihan jawaban tidak tersedia untuk soal ini.', {
        field: 'value',
      });
    }
    if (value === question.otherOption) return { value, otherText: otherText ?? null };
  }
  if (otherText) {
    throw apiError('VALIDATION_ERROR', 'Isian "lainnya" hanya untuk opsi lainnya.', {
      field: 'otherText',
    });
  }
  return { value, otherText: null };
}

/**
 * Autosave jawaban (idempoten). Soal boleh dijawab bila current + aktif + belum dihapus,
 * atau bila termasuk urutan beku responden dan belum dihapus (versi lama yang dibekukan).
 */
export async function saveAnswer(respondent, questionId, input) {
  const db = getPool();
  const question = await questions.findById(db, questionId);
  const usable =
    question &&
    !question.deletedAt &&
    ((question.isCurrent && question.isActive) ||
      (await isInFrozenOrder(db, respondent.id, question.id)));
  if (!usable) throw apiError('NOT_FOUND', 'Soal tidak ditemukan atau tidak aktif.');

  const { value, otherText } = normalizeAnswer(question, input);
  // Status dicek ulang di bawah kunci: guard middleware bisa sudah basi bila submit sedang commit.
  const answer = await withTransaction(async (client) => {
    await lockSurveying(client, respondent.id);
    return answers.upsertAnswer(client, {
      respondentId: respondent.id,
      questionId: question.id,
      value,
      otherText,
      questionTextSnap: question.text,
    });
  });
  respondents.touchLastActive(db, respondent.id).catch(() => {});
  return { ok: true, answer };
}

async function lockSurveying(client, respondentId) {
  const locked = await lockRespondent(client, respondentId);
  if (locked?.status !== 'SURVEYING') throw forbiddenStage(locked?.status);
}

async function isInFrozenOrder(db, respondentId, questionId) {
  const frozen = frozenIdsOf(await respondents.findSurveyState(db, respondentId));
  return Boolean(frozen?.includes(questionId));
}

/** POST /survey/submit: 422 bila belum lengkap; sukses → SHOPPING + snapshot saldo awal. */
export async function submitSurvey(respondent) {
  const attentionPassed = await withTransaction(async (client) => {
    // Kunci dulu, baru baca jawaban: yang dinilai sama persis dengan yang tersimpan.
    await lockSurveying(client, respondent.id);
    const passed = await assessSurvey(client, respondent.id);
    const setting = await settingsRepo.getSettings(client);
    const moved = await respondents.completeSurvey(client, respondent.id, {
      saldoAwal: setting.saldoAwal,
      attentionPassed: passed,
    });
    if (!moved) throw forbiddenStage(await respondents.findStatus(client, respondent.id));
    await recordBehaviorEvent(client, respondent.id, {
      type: 'STAGE_COMPLETE',
      meta: { stage: 'SURVEYING' },
    });
    await recordBehaviorEvent(client, respondent.id, {
      type: 'STAGE_ENTER',
      meta: { stage: 'SHOPPING' },
    });
    return passed;
  });
  return { ok: true, nextRoute: '/belanja', attentionPassed };
}

/** Pastikan semua soal responden terjawab, lalu kembalikan hasil attention check. */
async function assessSurvey(db, respondentId) {
  const activeQuestions = await questions.listActiveCurrent(db);
  const answerByQ = await answers.mapByRespondent(db, respondentId);
  const frozenIds = frozenIdsOf(await respondents.findSurveyState(db, respondentId));
  const byId = await loadQuestionMap(db, activeQuestions, frozenIds);
  const ids = resolveQuestionSet({
    frozenIds,
    initialIds: activeQuestions.map((q) => q.id),
    activeQuestions,
    byId,
  });

  if (ids.length === 0) {
    throw apiError('INCOMPLETE_SURVEY', 'Belum ada soal yang bisa diisi. Hubungi peneliti.', {
      missingQuestionIds: [],
      missingCount: 0,
    });
  }

  const missingQuestionIds = ids.filter((id) => !isAnswerComplete(byId.get(id), answerByQ.get(id)));
  if (missingQuestionIds.length > 0) {
    throw apiError(
      'INCOMPLETE_SURVEY',
      'Masih ada soal yang belum diisi. Lengkapi dulu sebelum lanjut.',
      { missingQuestionIds, missingCount: missingQuestionIds.length },
    );
  }
  return evaluateAttention(
    ids.map((id) => byId.get(id)),
    answerByQ,
  );
}

function forbiddenStage(status) {
  return apiError('FORBIDDEN_STAGE', 'Tahap ini tidak tersedia untuk status Anda saat ini.', {
    status,
    nextRoute: nextRouteForStatus(status),
  });
}
