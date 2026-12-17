import { questionContentChanged } from '@survei/shared/question-version.js';

import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import { apiError } from '../lib/api-error.js';
import { deleteUploadFile, processAndStoreImage } from '../lib/storage/image.js';
import * as questions from '../repositories/question.repo.js';
import * as respondents from '../repositories/respondent.repo.js';
import { createAuditLog } from './audit.service.js';

const toAdminRow = (q) => ({
  id: q.id,
  code: q.code,
  version: q.version,
  type: q.type,
  section: q.section,
  options: q.options,
  otherOption: q.otherOption,
  text: q.text,
  order: q.order,
  labels: q.labels,
  isActive: q.isActive,
  isReverseCoded: q.isReverseCoded,
  isAttentionCheck: q.isAttentionCheck,
  expectedValue: q.expectedValue,
  imageUrl: q.imageUrl,
  imageAlt: q.imageAlt,
  answerCount: q.answerCount,
  createdAt: q.createdAt,
});

/** expectedValue hanya bermakna untuk attention check; opsi hanya untuk pilihan ganda. */
function fieldsFrom(data) {
  const isChoice = data.type === 'CHOICE';
  return {
    type: isChoice ? 'CHOICE' : 'LIKERT',
    section: data.section ?? null,
    options: isChoice ? data.options : null,
    otherOption: isChoice ? (data.otherOption ?? null) : null,
    text: data.text,
    order: data.order,
    labels: isChoice ? null : data.labels,
    isActive: data.isActive,
    isReverseCoded: data.isReverseCoded,
    isAttentionCheck: data.isAttentionCheck,
    expectedValue: data.isAttentionCheck ? (data.expectedValue ?? null) : null,
    imageAlt: data.imageAlt,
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
      // Kode bekas soal terhapus boleh dipakai lagi: UNIQUE (code, version) mencakup baris terhapus.
      version: (await questions.maxVersionOfCode(db, data.code)) + 1,
      ...fieldsFrom(data),
    });
  } catch (error) {
    // Dua admin membuat kode yang sama bersamaan.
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
 * FR-A-12: soal berjawaban yang teks/jenis/opsinya berubah → versi baru (versi lama non-current &
 * nonaktif untuk jawaban historis). Selain itu diperbarui di tempat.
 */
export async function updateQuestion(admin, id, data) {
  const result = await withTransaction(async (client) => {
    const existing = await questions.findById(client, id, { forUpdate: true });
    if (!existing || existing.deletedAt || !existing.isCurrent) {
      throw apiError('NOT_FOUND', 'Soal tidak ditemukan.');
    }
    const hasAnswers = (await questions.countAnswers(client, existing.id)) > 0;
    const fields = fieldsFrom(data);
    if (hasAnswers && questionContentChanged(existing, fields)) {
      await questions.retireVersion(client, existing.id);
      const created = await questions.insertQuestion(client, {
        code: existing.code,
        version: existing.version + 1,
        ...fields,
        labels: fields.type === 'CHOICE' ? null : (data.labels ?? existing.labels),
        imageUrl: existing.imageUrl,
        imageAlt: fields.imageAlt === undefined ? existing.imageAlt : fields.imageAlt,
      });
      return { existing, question: created, versioned: true };
    }
    const updated = await questions.updateQuestion(client, existing.id, fields);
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
  if (!existing || existing.deletedAt || !existing.isCurrent) {
    throw apiError('NOT_FOUND', 'Soal tidak ditemukan.');
  }
  const answerCount = await questions.countAnswers(db, existing.id);
  await questions.softDeleteByCode(db, existing.code);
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

/** Soal current yang belum dihapus, dikunci untuk perubahan gambar. */
async function lockCurrent(client, id) {
  const existing = await questions.findById(client, id, { forUpdate: true });
  if (!existing || existing.deletedAt || !existing.isCurrent) {
    throw apiError('NOT_FOUND', 'Soal tidak ditemukan.');
  }
  return existing;
}

/**
 * Ganti/lepas gambar soal (`imageUrl` null = lepas). Gambar adalah bagian stimulus, jadi soal
 * berjawaban mendapat versi baru (FR-A-12) dan versi lama tetap memegang gambarnya.
 */
export async function replaceQuestionImage(client, existing, imageUrl) {
  if ((await questions.countAnswers(client, existing.id)) === 0) {
    return { question: await questions.setImage(client, existing.id, imageUrl), versioned: false };
  }
  await questions.retireVersion(client, existing.id);
  const created = await questions.insertQuestion(client, {
    ...existing,
    version: existing.version + 1,
    imageUrl,
    imageAlt: imageUrl ? existing.imageAlt : null,
  });
  return { question: created, versioned: true };
}

/** Hapus file lama bila tidak ada baris soal lain (versi mana pun) yang masih memakainya. */
export async function deleteImageIfUnused(db, imageUrl) {
  if (imageUrl && (await questions.countImageReferences(db, imageUrl)) === 0) {
    await deleteUploadFile(imageUrl);
  }
}

async function applyImage(admin, id, imageUrl, action) {
  let result;
  try {
    result = await withTransaction(async (client) => {
      const existing = await lockCurrent(client, id);
      return {
        previous: existing.imageUrl,
        ...(await replaceQuestionImage(client, existing, imageUrl)),
      };
    });
  } catch (error) {
    if (imageUrl) await deleteUploadFile(imageUrl);
    throw error;
  }
  await deleteImageIfUnused(getPool(), result.previous);
  await createAuditLog(admin.email, action, {
    questionId: result.question.id,
    code: result.question.code,
    version: result.question.version,
    versioned: result.versioned,
    imageUrl,
  });
  return { question: toAdminRow(result.question), versioned: result.versioned };
}

export async function uploadQuestionImage(admin, id, buffer) {
  const stored = await processAndStoreImage(buffer);
  if (!stored.ok) {
    const error = apiError('VALIDATION_ERROR', stored.error.message);
    if (stored.error.code === 'TOO_LARGE') error.status = 413;
    throw error;
  }
  return applyImage(admin, id, stored.publicUrl, 'ADMIN_UPLOAD_QUESTION_IMAGE');
}

export async function removeQuestionImage(admin, id) {
  return applyImage(admin, id, null, 'ADMIN_DELETE_QUESTION_IMAGE');
}

/** Dipanggil sebelum menerima upload agar file tidak diproses untuk soal yang tidak ada. */
export async function assertQuestionExists(id) {
  const existing = await questions.findById(getPool(), id);
  if (!existing || existing.deletedAt || !existing.isCurrent) {
    throw apiError('NOT_FOUND', 'Soal tidak ditemukan.');
  }
}
