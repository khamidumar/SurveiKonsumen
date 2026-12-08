import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import { apiError } from '../lib/api-error.js';
import { consumeImportToken, createImportToken } from '../lib/excel/import-token.js';
import { deleteUploadFile } from '../lib/storage/image.js';
import {
  cleanupStaleTempDirs,
  cleanupTempDir,
  normalizeKodeFromFilename,
  promoteTempFile,
  saveTempNormalizedImage,
} from '../lib/storage/photo-import.js';
import { getLogger } from '../middleware/logger.js';
import * as questions from '../repositories/question.repo.js';
import { createAuditLog } from './audit.service.js';
import { requireImportToken, transactionFailed } from './import-common.js';
import { deleteImageIfUnused, replaceQuestionImage } from './question.service.js';

export const QUESTION_IMAGE_KIND = 'question-images';

/** Satu file → item pratinjau (matched / no_match / invalid). Nama file = kode soal. */
async function previewItem(token, file, question, seen) {
  const kode = normalizeKodeFromFilename(file.originalname);
  const base = {
    originalName: file.originalname,
    kode,
    matchedCode: question?.code ?? null,
    matchedLabel: question?.text ?? null,
    hasExisting: Boolean(question?.imageUrl),
  };
  if (file.tooLarge) return { ...base, status: 'invalid', reason: 'Ukuran file melebihi 2 MB.' };
  if (question && seen.has(question.code)) {
    return {
      ...base,
      status: 'invalid',
      reason: `Kode ${question.code} muncul lebih dari sekali.`,
    };
  }
  const saved = await saveTempNormalizedImage(token, file.buffer);
  if (saved.error) return { ...base, status: 'invalid', reason: saved.error };
  if (!question) {
    return { ...base, status: 'no_match', reason: `Tidak ada soal dengan kode "${kode}".` };
  }
  seen.add(question.code);
  return { ...base, status: 'matched', tempFileName: saved.tempFileName, ext: saved.ext };
}

export async function previewQuestionImages(admin, files) {
  cleanupStaleTempDirs().catch(() => undefined);
  if (files.length === 0) {
    throw apiError('VALIDATION_ERROR', 'Pilih minimal 1 file gambar (field: files).');
  }
  const tokenPayload = createImportToken(QUESTION_IMAGE_KIND, admin.userId, { items: [] });
  const { token } = tokenPayload;
  const items = [];
  try {
    const current = await questions.listForAdmin(getPool());
    const byCode = new Map(current.map((q) => [q.code.toLowerCase(), q]));
    const seen = new Set();
    for (const file of files) {
      const question = byCode.get(normalizeKodeFromFilename(file.originalname)) ?? null;
      items.push(await previewItem(token, file, question, seen));
    }
  } catch (error) {
    await cleanupTempDir(token);
    consumeImportToken(token);
    getLogger().error({ err: error?.message }, '[import] Pratinjau gambar soal gagal');
    throw apiError('PREVIEW_FAILED', 'Gagal memproses pratinjau gambar.');
  }
  tokenPayload.data.items.push(...items);

  const count = (fn) => items.filter(fn).length;
  return {
    importToken: token,
    summary: {
      total: items.length,
      matched: count((i) => i.status === 'matched'),
      noMatch: count((i) => i.status === 'no_match'),
      invalid: count((i) => i.status === 'invalid'),
      alreadyHasImage: count((i) => i.status === 'matched' && i.hasExisting),
    },
    items: items.map((i) => ({ ...i, hasPreview: Boolean(i.tempFileName) })),
  };
}

async function promoteAll(token, matched) {
  const promoted = [];
  try {
    for (const item of matched) {
      promoted.push({ item, url: await promoteTempFile(token, item.tempFileName, item.ext) });
    }
  } catch (error) {
    await Promise.all(promoted.map((p) => deleteUploadFile(p.url)));
    getLogger().error({ err: error?.message }, '[import] Salin gambar soal gagal');
    throw apiError('FILE_COPY_FAILED', 'Gagal menyalin file gambar.');
  }
  return promoted;
}

/**
 * Soal dicari ulang lewat kode (dikunci) saat commit: soal yang mendapat versi baru setelah
 * pratinjau tetap menerima gambarnya; soal yang dihapus dilewati.
 */
async function applyImages(client, promoted, overwriteExisting) {
  const applied = [];
  const skipped = [];
  for (const p of promoted) {
    const existing = await questions.findCurrentByCode(client, p.item.matchedCode, {
      forUpdate: true,
    });
    if (!existing) {
      skipped.push(p);
    } else if (existing.imageUrl && !overwriteExisting) {
      skipped.push({ ...p, existing: true });
    } else {
      const result = await replaceQuestionImage(client, existing, p.url);
      applied.push({ ...p, previous: existing.imageUrl, versioned: result.versioned });
    }
  }
  return { applied, skipped };
}

export async function commitQuestionImages(admin, { importToken, overwriteExisting }) {
  const entry = requireImportToken(
    importToken,
    QUESTION_IMAGE_KIND,
    admin.userId,
    'Token pratinjau tidak valid atau sudah kedaluwarsa.',
  );
  const items = entry.data.items ?? [];
  const matched = items.filter((i) => i.status === 'matched' && i.tempFileName && i.ext);
  const close = async () => {
    consumeImportToken(importToken);
    await cleanupTempDir(importToken);
  };
  if (matched.length === 0) {
    await close();
    throw apiError('NO_MATCHED_FILES', 'Tidak ada gambar yang cocok untuk disimpan.');
  }

  const promoted = await promoteAll(importToken, matched);
  let result;
  try {
    result = await withTransaction((client) => applyImages(client, promoted, overwriteExisting));
  } catch (error) {
    await Promise.all(promoted.map((p) => deleteUploadFile(p.url)));
    throw transactionFailed(error, QUESTION_IMAGE_KIND, 'Gagal menyimpan gambar soal.');
  }
  const { applied, skipped } = result;
  await Promise.all(skipped.map((p) => deleteUploadFile(p.url)));
  for (const a of applied) await deleteImageIfUnused(getPool(), a.previous);
  await close();

  const summary = {
    savedCount: applied.length,
    versionedCount: applied.filter((a) => a.versioned).length,
    overwrittenCount: applied.filter((a) => a.previous).length,
    skippedExisting: skipped.filter((s) => s.existing).length,
  };
  if (applied.length > 0) {
    await createAuditLog(admin.email, 'ADMIN_IMPORT_QUESTION_IMAGES', {
      total: items.length,
      matched: matched.length,
      ...summary,
    });
  }
  return { ok: true, ...summary };
}
