import { formatWibFileStamp } from '@survei/shared/time.js';

import { buildRespondentSummary } from '../lib/excel/summary-respondent.js';
import { buildDashboardSummary } from '../lib/excel/summary-workbook.js';
import { getRespondentDetail } from './admin-respondent.service.js';
import { createAuditLog } from './audit.service.js';
import { getProfileStats } from './profile.service.js';
import { getDashboardStats } from './stats.service.js';

export function summaryFilename(kind, now = new Date()) {
  return `survei-konsumen_rangkuman-${kind}_${formatWibFileStamp(now)}.xlsx`;
}

/** Rangkuman dashboard dengan filter yang sama seperti panel "Kecenderungan belanja". */
export async function dashboardSummaryWorkbook(admin, filters, now = new Date()) {
  const [stats, profile] = await Promise.all([getDashboardStats(), getProfileStats(filters)]);
  await createAuditLog(admin.email, 'ADMIN_EXPORT', { scope: 'summary', format: 'xlsx', filters });
  return buildDashboardSummary({ stats, profile, filters, exportedAt: now });
}

/** Rangkuman satu responden; audit hanya mencatat id (tanpa nama atau tanggal lahir). */
export async function respondentSummaryWorkbook(admin, id, now = new Date()) {
  const detail = await getRespondentDetail(id);
  await createAuditLog(admin.email, 'ADMIN_EXPORT', {
    scope: 'respondent',
    format: 'xlsx',
    respondentId: detail.respondent.id,
  });
  return buildRespondentSummary({ detail, exportedAt: now });
}
