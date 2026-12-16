import { getLogger } from '../../middleware/logger.js';
import { createCsvSink, createXlsxSink } from '../../lib/excel/export-writer.js';
import * as respondents from '../../services/admin-respondent.service.js';
import { listMatchingRespondents } from '../../services/data-export.service.js';
import {
  dashboardSummaryWorkbook,
  dataSummaryWorkbook,
  guideWorkbook,
  respondentSummaryWorkbook,
} from '../../services/export-summary.service.js';
import { auditExport, exportFilename, writeExport } from '../../services/export.service.js';

export async function list(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await respondents.listRespondents(req.valid.query));
}

/** Menu "Data & Ekspor": responden yang cocok dengan filter. */
export async function listMatching(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await listMatchingRespondents(req.valid.query));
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

export async function closeUnfinished(req, res) {
  res.json(await respondents.closeUnfinishedRespondents(req.admin));
}

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * Ekspor di-stream langsung ke respons. Header sudah terkirim saat data ditulis, jadi
 * kegagalan di tengah jalan memutus koneksi (unduhan gagal, bukan file setengah jadi).
 */
export async function exportData(req, res) {
  const { format, sheet, ...filters } = req.valid.query;
  await auditExport(req.admin, req.valid.query);
  const csv = format === 'csv';
  // attachment() menebak Content-Type dari ekstensi, jadi tipe diset sesudahnya.
  res.attachment(exportFilename(req.valid.query)).set({
    'Content-Type': csv ? 'text/csv; charset=utf-8' : XLSX_TYPE,
    'Cache-Control': 'no-store',
  });
  const sink = csv ? createCsvSink(res, sheet) : createXlsxSink(res);
  try {
    await writeExport(sink, filters);
    if (csv) res.end();
  } catch (error) {
    if (error?.message !== 'EXPORT_ABORTED') {
      getLogger().error({ code: error?.code ?? 'UNKNOWN', format }, '[export] gagal');
    }
    res.destroy(error);
  }
}

/** Buku kerja kecil: dibentuk penuh dulu (error jadi respons JSON biasa), baru ditulis ke respons. */
async function sendWorkbook(res, workbook, filename) {
  res.attachment(filename).set({ 'Content-Type': XLSX_TYPE, 'Cache-Control': 'no-store' });
  await workbook.xlsx.write(res);
  res.end();
}

export async function exportDashboardSummary(req, res) {
  const { workbook, filename } = await dashboardSummaryWorkbook(req.admin, req.valid.query);
  await sendWorkbook(res, workbook, filename);
}

export async function exportDataSummary(req, res) {
  const { workbook, filename } = await dataSummaryWorkbook(req.admin, req.valid.query);
  await sendWorkbook(res, workbook, filename);
}

export async function exportGuide(req, res) {
  const { workbook, filename } = await guideWorkbook(req.admin);
  await sendWorkbook(res, workbook, filename);
}

export async function exportRespondentSummary(req, res) {
  const { workbook, filename } = await respondentSummaryWorkbook(req.admin, req.params.id);
  await sendWorkbook(res, workbook, filename);
}
