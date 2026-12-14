import { EXPORT_SHEET_NAMES } from '@survei/shared/constants.js';
import { formatRespondentId } from '@survei/shared/format.js';

import { withReadSnapshot } from '../db/transaction.js';
import { filteredFilename } from '../lib/export-filename.js';
import {
  answerHeaders,
  dataRespondenRow,
  detailItemRows,
  jawabanRow,
  kamusProdukRow,
  kamusSoalRow,
  katalogRows,
  logRow,
  SHEET_HEADERS,
  transaksiRow,
} from '../lib/excel/export-sheets.js';
import * as repo from '../repositories/export.repo.js';
import { createAuditLog } from './audit.service.js';
import { findMatchingRespondents } from './data-export.service.js';

const RESPONDENT_BATCH_SIZE = 200;
const EVENT_BATCH_SIZE = 1000;

/** `Data Survei Lengkap - <filter> (...).xlsx` atau `<Sheet> - <filter> (...).csv`. */
export function exportFilename({ format, sheet, ...filters }, now = new Date()) {
  return format === 'csv'
    ? filteredFilename(sheet, filters, 'csv', now)
    : filteredFilename('Data Survei Lengkap', filters, 'xlsx', now);
}

async function writeRespondentSheets(client, sink, ids, columns) {
  for (let start = 0; start < ids.length; start += RESPONDENT_BATCH_SIZE) {
    const batch = await repo.listRespondentsByIds(
      client,
      ids.slice(start, start + RESPONDENT_BATCH_SIZE),
    );
    const d = await repo.loadBatchDetails(
      client,
      batch.map((r) => r.id),
    );
    for (const r of batch) {
      const id = formatRespondentId(r.seq);
      const order = d.orders.get(r.id) ?? null;
      const displays = d.displays.get(r.id) ?? [];
      sink.addRow('Data_Responden', dataRespondenRow(r));
      sink.addRow('Jawaban_Survei', jawabanRow(id, columns, d.answers.get(r.id)));
      sink.addRow('Transaksi_Belanja', transaksiRow(id, order, d.insufficient.get(r.id) ?? 0));
      for (const row of detailItemRows(id, order)) sink.addRow('Detail_Item_Belanja', row);
      for (const row of katalogRows(id, displays, d.viewed.get(r.id), order)) {
        sink.addRow('Katalog_Ditampilkan', row);
      }
    }
    await sink.flush();
  }
}

async function writeLogSheet(client, sink, ids) {
  if (ids.length === 0) return;
  let cursor = null;
  for (;;) {
    const events = await repo.listEventBatch(client, ids, cursor, EVENT_BATCH_SIZE);
    if (events.length === 0) return;
    for (const event of events) sink.addRow('Log_Perilaku', logRow(event));
    const last = events[events.length - 1];
    cursor = { serverTs: last.cursorTs, id: last.id };
    await sink.flush();
  }
}

/**
 * Tulis 8 sheet PRD §11 ke `sink` dari satu snapshot data (REPEATABLE READ), per batch
 * agar aman untuk ribuan responden. Hanya responden yang cocok dengan `filters` (menu
 * "Data & Ekspor"); kamus soal dan produk tidak disaring. Responden pratinjau tidak pernah ikut.
 */
export async function writeExport(sink, filters) {
  await withReadSnapshot(async (client) => {
    const ids = (await findMatchingRespondents(client, filters)).map((r) => r.id);
    const columns = await repo.listAnsweredQuestionCodes(client);
    for (const name of EXPORT_SHEET_NAMES) {
      sink.addSheet(name, name === 'Jawaban_Survei' ? answerHeaders(columns) : SHEET_HEADERS[name]);
    }
    await writeRespondentSheets(client, sink, ids, columns);
    await writeLogSheet(client, sink, ids);
    for (const q of await repo.listQuestionDictionary(client)) {
      sink.addRow('Kamus_Soal', kamusSoalRow(q));
    }
    for (const p of await repo.listProductDictionary(client)) {
      sink.addRow('Kamus_Produk', kamusProdukRow(p));
    }
    await sink.flush();
  });
  await sink.finish();
}

/** Audit memuat filter (tanpa nama atau tanggal lahir). */
export async function auditExport(admin, { format, sheet, ...filters }) {
  await createAuditLog(admin.email, 'ADMIN_EXPORT', {
    scope: 'data',
    format,
    sheet: sheet ?? null,
    filters,
  });
}
