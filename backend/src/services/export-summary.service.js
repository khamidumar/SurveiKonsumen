import { formatRespondentId } from '@survei/shared/format.js';

import { getPool } from '../db/pool.js';
import { dashboardFilename, filteredFilename, respondentFilename } from '../lib/export-filename.js';
import { describeDataFilters } from '../lib/export-filter-text.js';
import { buildGuideWorkbook } from '../lib/excel/guide-workbook.js';
import { buildRespondentSummary } from '../lib/excel/summary-respondent.js';
import { buildDashboardSummary } from '../lib/excel/summary-workbook.js';
import { listActiveCurrent } from '../repositories/question.repo.js';
import { getRespondentDetail } from './admin-respondent.service.js';
import { createAuditLog } from './audit.service.js';
import { findMatchingRespondents, statsOf } from './data-export.service.js';
import { getProfileStats, summarizeProfiles } from './profile.service.js';
import { getDashboardStats } from './stats.service.js';

/** Rangkuman dashboard dengan filter yang sama seperti panel "Kecenderungan belanja". */
export async function dashboardSummaryWorkbook(admin, filters, now = new Date()) {
  const [stats, profile] = await Promise.all([getDashboardStats(), getProfileStats(filters)]);
  await createAuditLog(admin.email, 'ADMIN_EXPORT', { scope: 'summary', format: 'xlsx', filters });
  return {
    workbook: buildDashboardSummary({ stats, profile, filters, exportedAt: now }),
    filename: dashboardFilename(now),
  };
}

/** Panduan kecenderungan: tanpa data responden dan tanpa filter. */
export async function guideWorkbook(admin) {
  const questions = await listActiveCurrent(getPool());
  await createAuditLog(admin.email, 'ADMIN_EXPORT', { scope: 'guide', format: 'xlsx' });
  return {
    workbook: buildGuideWorkbook({ questions: new Map(questions.map((q) => [q.code, q.text])) }),
    filename: 'Panduan Kecenderungan.xlsx',
  };
}

/** Rangkuman satu responden; audit hanya mencatat id (tanpa nama atau tanggal lahir). */
export async function respondentSummaryWorkbook(admin, id, now = new Date()) {
  const detail = await getRespondentDetail(id);
  await createAuditLog(admin.email, 'ADMIN_EXPORT', {
    scope: 'respondent',
    format: 'xlsx',
    respondentId: detail.respondent.id,
  });
  return {
    workbook: buildRespondentSummary({ detail, exportedAt: now }),
    filename: respondentFilename(detail.respondent, now),
  };
}

const FLAGGED_NOTE = {
  true: 'Respons bermasalah (duplikat, gagal cek perhatian, terlalu cepat) dibuang lewat filter.',
  false:
    'Respons bermasalah (duplikat, gagal cek perhatian, terlalu cepat) ikut dihitung. Centang "Buang data bermasalah" untuk membuangnya.',
};

/**
 * Rangkuman dari menu "Data & Ekspor": semua angka dihitung dari responden yang cocok dengan
 * filter (sama dengan daftar di layar), ditambah sheet Daftar_Responden berisi nama.
 * Tipe pembeli hanya dari responden yang sudah selesai, seperti di dashboard.
 */
export async function dataSummaryWorkbook(admin, filters, now = new Date()) {
  const matched = await findMatchingRespondents(getPool(), filters);
  const completed = matched.filter((r) => r.status === 'COMPLETED');
  const profile = summarizeProfiles(completed, {
    groupBy: 'none',
    includeFlagged: !filters.excludeFlagged,
    excludedFlagged: 0,
  });
  await createAuditLog(admin.email, 'ADMIN_EXPORT', {
    scope: 'data-summary',
    format: 'xlsx',
    filters,
  });
  const respondents = matched.map((r) => ({
    idResponden: formatRespondentId(r.seq),
    nama: r.nama,
    usia: r.usia,
    status: r.status,
    typeLabel: r.profile.type.label,
    tertinggi: r.tertinggi,
    terendah: r.terendah,
    kriteriaDominan: r.kriteriaDominan,
  }));
  return {
    workbook: buildDashboardSummary({
      stats: statsOf(matched),
      profile,
      exportedAt: now,
      filterLabel: describeDataFilters(filters),
      flaggedNote: FLAGGED_NOTE[Boolean(filters.excludeFlagged)],
      respondents,
    }),
    filename: filteredFilename('Rangkuman Survei', filters, 'xlsx', now),
  };
}
