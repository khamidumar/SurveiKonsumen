import { dashboardFilename, respondentFilename } from '../lib/export-filename.js';
import { buildRespondentSummary } from '../lib/excel/summary-respondent.js';
import { buildDashboardSummary } from '../lib/excel/summary-workbook.js';
import { getRespondentDetail } from './admin-respondent.service.js';
import { createAuditLog } from './audit.service.js';
import { getProfileStats } from './profile.service.js';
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
