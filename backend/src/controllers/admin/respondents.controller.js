import { getLogger } from '../../middleware/logger.js';
import { createCsvSink, createXlsxSink } from '../../lib/excel/export-writer.js';
import * as respondents from '../../services/admin-respondent.service.js';
import {
  dashboardSummaryWorkbook,
  respondentSummaryWorkbook,
  summaryFilename,
} from '../../services/export-summary.service.js';
import { auditExport, exportFilename, writeExport } from '../../services/export.service.js';

export async function list(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await respondents.listRespondents(req.valid.query));
}

export async function detail(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await respondents.getRespondentDetail(req.params.id));
}

export async function purge(req, res) {
  res.json(await respondents.purgeAllRespondents(req.admin, req.valid.body.password));
}

export async function deleteSelected(req, res) {
  res.json(await respondents.deleteRespondents(req.admin, req.valid.body));
}

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * Ekspor di-stream langsung ke respons. Header sudah terkirim saat data ditulis, jadi
 * kegagalan di tengah jalan memutus koneksi (unduhan gagal, bukan file setengah jadi).
 */
export async function exportData(req, res) {
  const { scope, format, sheet } = req.valid.query;
  await auditExport(req.admin, { scope, format, sheet });
  const csv = format === 'csv';
  res.set({
    'Content-Type': csv ? 'text/csv; charset=utf-8' : XLSX_TYPE,
    'Content-Disposition': `attachment; filename="${exportFilename(format, sheet)}"`,
    'Cache-Control': 'no-store',
  });
  const sink = csv ? createCsvSink(res, sheet) : createXlsxSink(res);
  try {
    await writeExport(sink, scope);
    if (csv) res.end();
  } catch (error) {
    if (error?.message !== 'EXPORT_ABORTED') {
      getLogger().error({ code: error?.code ?? 'UNKNOWN', scope, format }, '[export] gagal');
    }
    res.destroy(error);
  }
}

/** Buku kerja kecil: dibentuk penuh dulu (error jadi respons JSON biasa), baru ditulis ke respons. */
async function sendWorkbook(res, workbook, filename) {
  res.set({
    'Content-Type': XLSX_TYPE,
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Cache-Control': 'no-store',
  });
  await workbook.xlsx.write(res);
  res.end();
}

export async function exportDashboardSummary(req, res) {
  const workbook = await dashboardSummaryWorkbook(req.admin, req.valid.query);
  await sendWorkbook(res, workbook, summaryFilename('dashboard'));
}

export async function exportRespondentSummary(req, res) {
  const workbook = await respondentSummaryWorkbook(req.admin, req.params.id);
  await sendWorkbook(res, workbook, summaryFilename('responden'));
}
