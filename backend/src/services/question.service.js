import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import { apiError } from '../lib/api-error.js';
import * as questions from '../repositories/question.repo.js';
import * as respondents from '../repositories/respondent.repo.js';
import { createAuditLog } from './audit.service.js';

const toAdminRow = (q) => ({
  id: q.id,
  code: q.code,
  version: q.version,
  text: q.text,
  order: q.order,
  labels: q.labels,
  isActive: q.isActive,
  isReverseCoded: q.isReverseCoded,
  isAttentionCheck: q.isAttentionCheck,
  expectedValue: q.expectedValue,
  answerCount: q.answerCount,
  createdAt: q.createdAt,
});

/** expectedValue hanya bermakna untuk attention check. */
function fieldsFrom(data) {
  return {
    text: data.text,
    order: data.order,
    labels: data.labels,
    isActive: data.isActive,
    isReverseCoded: data.isReverseCoded,
    isAttentionCheck: data.isAttentionCheck,
    expectedValue: data.isAttentionCheck ? (data.expectedValue ?? null) : null,
  };
}

export async function listQuestions() {
  const db = getPool();
  const [rows, activeRespondentCount] = await Promise.all([
    questions.listForAdmin(db),
    respondents.countActive(db),
  ]);
  return { questions: rows.map(toAdminRow), activeRespondentCount };
}

export async function createQuestion(admin, data) {
  const db = getPool();
  if (await questions.findCurrentByCode(db, data.code)) {
    throw apiError('CONFLICT', 'Kode soal sudah digunakan. Gunakan kode lain.');
  }
  let created;
  try {
    created = await questions.insertQuestion(db, {
      code: data.code,
      version: 1,
      ...fieldsFrom(data),
    });
  } catch (error) {
    // (code, version=1) bisa masih dipakai baris soal terhapus.
    if (error.code === '23505')
      throw apiError('CONFLICT', 'Kode soal sudah digunakan. Gunakan kode lain.');
    throw error;
  }
  await createAuditLog(admin.email, 'ADMIN_CREATE_QUESTION', {
    questionId: created.id,
    code: created.code,
  });
  return { question: created };
}

/**
 * FR-A-12: soal berjawaban yang teksnya berubah → versi baru (versi lama non-current &
 * nonaktif untuk jawaban historis). Selain itu diperbarui di tempat.
 */
export async function updateQuestion(admin, id, data) {
  const result = await withTransaction(async (client) => {
    const existing = await questions.findById(client, id, { forUpdate: true });
    if (!existing || existing.deletedAt || !existing.isCurrent) {
      throw apiError('NOT_FOUND', 'Soal tidak ditemukan.');
    }
    const hasAnswers = (await questions.countAnswers(client, existing.id)) > 0;
    if (hasAnswers && existing.text !== data.text) {
      await questions.retireVersion(client, existing.id);
      const created = await questions.insertQuestion(client, {
        code: existing.code,
        version: existing.version + 1,
        ...fieldsFrom(data),
        labels: data.labels ?? existing.labels,
      });
      return { existing, question: created, versioned: true };
    }
    const updated = await questions.updateQuestion(client, existing.id, fieldsFrom(data));
    return { existing, question: updated, versioned: false };
  });

  if (result.versioned) {
    await createAuditLog(admin.email, 'ADMIN_UPDATE_QUESTION_VERSIONED', {
      questionId: result.existing.id,
      code: result.existing.code,
      oldVersion: result.existing.version,
      newVersion: result.question.version,
      newQuestionId: result.question.id,
    });
  } else {
    await createAuditLog(admin.email, 'ADMIN_UPDATE_QUESTION', {
      questionId: result.question.id,
      code: result.question.code,
      version: result.question.version,
    });
  }
  return { question: result.question, versioned: result.versioned };
}

/** Selalu soft delete (soal berjawaban tidak boleh dihapus permanen). */
export async function deleteQuestion(admin, id) {
  const db = getPool();
  const existing = await questions.findById(db, id);
  if (!existing || existing.deletedAt) throw apiError('NOT_FOUND', 'Soal tidak ditemukan.');
  const answerCount = await questions.countAnswers(db, existing.id);
  await questions.softDelete(db, existing.id);
  await createAuditLog(admin.email, 'ADMIN_DELETE_QUESTION', {
    questionId: existing.id,
    code: existing.code,
    version: existing.version,
    hadAnswers: answerCount > 0,
  });
  return { ok: true };
}

export async function reorderQuestions(admin, orderedIds) {
  if (new Set(orderedIds).size !== orderedIds.length) {
    throw apiError('VALIDATION_ERROR', 'ID soal duplikat.');
  }
  await withTransaction(async (client) => {
    if ((await questions.countCurrentByIds(client, orderedIds)) !== orderedIds.length) {
      throw apiError('NOT_FOUND', 'Sebagian soal tidak ditemukan.');
    }
    await questions.applyOrder(client, orderedIds);
  });
  await createAuditLog(admin.email, 'ADMIN_REORDER_QUESTIONS', { orderedIds });
  return { ok: true };
}
