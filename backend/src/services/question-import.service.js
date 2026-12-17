import { questionContentChanged } from '@survei/shared/question-version.js';
import {
  mergeWithExistingQuestion,
  QUESTION_IMPORT_REQUIRED_HEADERS,
  validateQuestionImportRow,
} from '@survei/shared/validators/question-import.js';

import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import { apiError } from '../lib/api-error.js';
import { consumeImportToken, createImportToken } from '../lib/excel/import-token.js';
import * as questions from '../repositories/question.repo.js';
import { createAuditLog } from './audit.service.js';
import {
  assertCommittable,
  parseWithHeaders,
  requireImportToken,
  transactionFailed,
} from './import-common.js';

export const QUESTION_IMPORT_MAX_ROWS = 500;

function validateRows(rows) {
  const validRows = [];
  const rowErrors = [];
  const seenCodes = new Set();
  for (const row of rows) {
    const rowNumber = Number(row.__rowNumber ?? '0');
    const res = validateQuestionImportRow(row);
    if (!res.ok) {
      rowErrors.push({ rowNumber, kode: row.kode_soal, messages: res.messages });
      continue;
    }
    const { kode } = res.data;
    if (kode && seenCodes.has(kode)) {
      rowErrors.push({
        rowNumber,
        kode,
        messages: [`Duplikat kode_soal "${kode}" di dalam file.`],
      });
      continue;
    }
    if (kode) seenCodes.add(kode);
    validRows.push({ rowNumber, ...res.data });
  }
  return { validRows, rowErrors };
}

/** new / update / version_bump (soal berjawaban yang isi atau penandanya berubah). */
function actionFor(row, existing) {
  if (!existing) return 'new';
  const changed =
    questionContentChanged(existing, row) ||
    existing.isReverseCoded !== row.isReverseCoded ||
    existing.isAttentionCheck !== row.isAttentionCheck ||
    (existing.expectedValue ?? null) !== (row.expectedValue ?? null);
  return changed && existing.answerCount > 0 ? 'version_bump' : 'update';
}

function previewWarnings(items) {
  const warnings = [];
  const textCounts = new Map();
  for (const r of items) {
    const key = r.text.toLowerCase();
    textCounts.set(key, (textCounts.get(key) ?? 0) + 1);
  }
  for (const [text, count] of textCounts) {
    if (count > 1) warnings.push(`Teks soal duplikat di file: "${text.slice(0, 60)}..."`);
  }
  if (!items.some((i) => i.isAttentionCheck && i.isActive)) {
    warnings.push('Tidak ada soal attention check aktif dalam file impor.');
  }
  return warnings;
}

export async function previewQuestionImport(admin, file) {
  const parsed = await parseWithHeaders(file, {
    maxRows: QUESTION_IMPORT_MAX_ROWS,
    requiredHeaders: QUESTION_IMPORT_REQUIRED_HEADERS,
    headerMessage: (missing) => `Kolom wajib tidak ditemukan: ${missing}.`,
  });
  const { validRows, rowErrors } = validateRows(parsed.rows);

  const current = await questions.listCurrentWithAnswerCount(getPool());
  const byCode = new Map(current.map((q) => [q.code.toUpperCase(), q]));
  const items = validRows.map((r, idx) => {
    const existing = r.kode ? byCode.get(r.kode.toUpperCase()) : null;
    const merged = mergeWithExistingQuestion(r, existing, parsed.headers);
    return {
      ...merged,
      row: r,
      action: actionFor(merged, existing),
      targetQuestionId: existing?.id ?? null,
      order: idx + 1,
    };
  });
  const count = (action) => items.filter((i) => i.action === action).length;

  const token = createImportToken('questions', admin.userId, {
    items,
    headers: parsed.headers,
    totalRows: parsed.rows.length,
    errorCount: rowErrors.length,
  });
  return {
    importToken: token.token,
    summary: {
      totalRows: parsed.rows.length,
      validCount: validRows.length,
      errorCount: rowErrors.length,
      newCount: count('new'),
      updateCount: count('update'),
      versionBumpCount: count('version_bump'),
    },
    rowErrors,
    warnings: previewWarnings(items),
    sampleValid: items.slice(0, 10).map((i) => ({
      kode: i.kode ?? '(otomatis)',
      text: i.text.slice(0, 80),
      action: i.action,
      isAttentionCheck: i.isAttentionCheck,
    })),
  };
}

/** Kode otomatis berikutnya `Qnn` (lebih besar dari semua kode Q<angka> yang ada). */
export function nextAutoCode(allCodes, taken) {
  let maxN = 0;
  for (const code of allCodes) {
    const m = /^Q(\d+)$/i.exec(code.trim());
    if (m) maxN = Math.max(maxN, Number(m[1]));
    taken.add(code.toUpperCase());
  }
  let n = maxN + 1;
  while (taken.has(`Q${String(n).padStart(2, '0')}`)) n += 1;
  const code = `Q${String(n).padStart(2, '0')}`;
  taken.add(code);
  return code;
}

const fieldsOf = (item) => ({
  type: item.type,
  section: item.section,
  options: item.options,
  otherOption: item.otherOption,
  text: item.text,
  labels: item.labels ?? null,
  isActive: item.isActive,
  isReverseCoded: item.isReverseCoded,
  isAttentionCheck: item.isAttentionCheck,
  expectedValue: item.expectedValue,
});

const staleError = (code) =>
  apiError('CONFLICT', `Soal ${code} sudah berubah sejak pratinjau. Unggah ulang filenya.`);

/** Soal tujuan tiap baris (terkunci) + slot urutan yang saat ini mereka tempati, menaik. */
async function lockTargets(client, items) {
  const targets = new Map();
  for (const item of items) {
    if (!item.targetQuestionId) continue;
    const found = await questions.findById(client, item.targetQuestionId, { forUpdate: true });
    if (!found || !found.isCurrent || found.deletedAt) throw staleError(item.kode);
    targets.set(item.targetQuestionId, found);
  }
  const slots = [...targets.values()].map((q) => q.order).sort((a, b) => a - b);
  return { targets, slots };
}

/**
 * Pratinjau bisa berumur 15 menit: isi gabungan dan keputusan versi dihitung ulang dari baris
 * yang sudah terkunci dan jumlah jawaban saat ini.
 */
async function resolveAgainst(client, item, existing, headers) {
  const merged = mergeWithExistingQuestion(item.row, existing, headers);
  const answerCount = await questions.countAnswers(client, existing.id);
  return { ...item, ...merged, action: actionFor(merged, { ...existing, answerCount }) };
}

/**
 * Soal yang sudah ada bertukar di antara slot urutan mereka sendiri mengikuti baris file,
 * jadi file sebagian tidak melompati soal lain. Soal baru ditambah setelah urutan terbesar;
 * soal yang tidak ada di file tidak diubah.
 */
async function applyItems(client, items, headers) {
  const counts = { createdCount: 0, updatedCount: 0, versionedCount: 0 };
  const taken = new Set();
  const maxOrder = await questions.maxCurrentOrder(client);
  const { targets, slots } = await lockTargets(client, items);
  let slot = 0;

  for (const previewed of items) {
    const existing = targets.get(previewed.targetQuestionId) ?? null;
    const item = existing ? await resolveAgainst(client, previewed, existing, headers) : previewed;
    if (item.action === 'version_bump' && existing) {
      await questions.retireVersion(client, existing.id);
      await questions.insertQuestion(client, {
        code: existing.code,
        version: existing.version + 1,
        order: slots[slot++],
        ...fieldsOf(item),
        imageUrl: existing.imageUrl,
        imageAlt: existing.imageAlt,
      });
      counts.versionedCount += 1;
    } else if (item.action === 'update' && existing) {
      await questions.updateQuestion(client, existing.id, {
        order: slots[slot++],
        ...fieldsOf(item),
      });
      counts.updatedCount += 1;
    } else if (item.action === 'new') {
      let code = item.kode;
      if (code && (await questions.findCurrentByCode(client, code))) throw staleError(code);
      if (code) taken.add(code.toUpperCase());
      else code = nextAutoCode(await questions.listAllCodes(client), taken);
      await questions.insertQuestion(client, {
        code,
        version: (await questions.maxVersionOfCode(client, code)) + 1,
        order: maxOrder + item.order,
        ...fieldsOf(item),
      });
      counts.createdCount += 1;
    }
  }
  return counts;
}

export async function commitQuestionImport(admin, { importToken, mode }) {
  const entry = requireImportToken(
    importToken,
    'questions',
    admin.userId,
    'Token pratinjau impor tidak valid atau sudah kedaluwarsa.',
  );
  const { items, headers, totalRows, errorCount } = entry.data;
  assertCommittable(items, errorCount, mode);

  let counts;
  try {
    counts = await withTransaction((client) => applyItems(client, items, headers));
  } catch (error) {
    throw transactionFailed(error, 'questions', 'Gagal menyimpan data impor ke database.');
  }

  consumeImportToken(importToken);
  await createAuditLog(admin.email, 'ADMIN_IMPORT_QUESTIONS', { totalRows, ...counts, mode });
  return { ok: true, ...counts };
}
