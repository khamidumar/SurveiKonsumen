import { EXPORT_SHEET_NAMES } from '@survei/shared/constants.js';
import { formatRespondentId } from '@survei/shared/format.js';
import { formatWibFileStamp } from '@survei/shared/time.js';

import { withReadSnapshot } from '../db/transaction.js';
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

const RESPONDENT_BATCH_SIZE = 200;
const EVENT_BATCH_SIZE = 1000;

export function exportFilename(format, sheet, now = new Date()) {
  const stamp = formatWibFileStamp(now);
  return format === 'csv'
    ? `survei-konsumen_${stamp}_${sheet}.csv`
    : `survei-konsumen_${stamp}.xlsx`;
}

async function writeRespondentSheets(client, sink, scope, codes) {
  let afterSeq = 0;
  for (;;) {
    const batch = await repo.listRespondentBatch(client, scope, afterSeq, RESPONDENT_BATCH_SIZE);
    if (batch.length === 0) return;
    const d = await repo.loadBatchDetails(
      client,
      batch.map((r) => r.id),
    );
    for (const r of batch) {
      const id = formatRespondentId(r.seq);
      const order = d.orders.get(r.id) ?? null;
      const displays = d.displays.get(r.id) ?? [];
      sink.addRow('Data_Responden', dataRespondenRow(r));
      sink.addRow('Jawaban_Likert', jawabanRow(id, codes, d.answers.get(r.id)));
      sink.addRow('Transaksi_Belanja', transaksiRow(id, order, d.insufficient.get(r.id) ?? 0));
      for (const row of detailItemRows(id, order, displays))
        sink.addRow('Detail_Item_Belanja', row);
      for (const row of katalogRows(id, displays, d.viewed.get(r.id), order)) {
        sink.addRow('Katalog_Ditampilkan', row);
      }
    }
    afterSeq = batch[batch.length - 1].seq;
    await sink.flush();
  }
}

async function writeLogSheet(client, sink, scope) {
  let cursor = null;
  for (;;) {
    const events = await repo.listEventBatch(client, scope, cursor, EVENT_BATCH_SIZE);
    if (events.length === 0) return;
    for (const event of events) sink.addRow('Log_Perilaku', logRow(event));
    const last = events[events.length - 1];
    cursor = { serverTs: last.cursorTs, id: last.id };
    await sink.flush();
  }
}

/**
 * Tulis 8 sheet PRD §11 ke `sink` dari satu snapshot data (REPEATABLE READ), per batch
 * agar aman untuk ribuan responden. Responden pratinjau tidak pernah ikut.
 */
export async function writeExport(sink, scope) {
  await withReadSnapshot(async (client) => {
    const codes = await repo.listAnsweredQuestionCodes(client);
    for (const name of EXPORT_SHEET_NAMES) {
      sink.addSheet(name, name === 'Jawaban_Likert' ? answerHeaders(codes) : SHEET_HEADERS[name]);
    }
    await writeRespondentSheets(client, sink, scope, codes);
    await writeLogSheet(client, sink, scope);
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

export async function auditExport(admin, { scope, format, sheet }) {
  await createAuditLog(admin.email, 'ADMIN_EXPORT', { scope, format, sheet: sheet ?? null });
}
