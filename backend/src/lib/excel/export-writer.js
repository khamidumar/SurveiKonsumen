import { once } from 'node:events';

import ExcelJS from 'exceljs';

/**
 * Sink ekspor: `addSheet(name, headers)`, `addRow(name, values)`, `flush()`, `finish()`.
 * Service ekspor tidak tahu formatnya (xlsx streaming atau CSV satu sheet).
 */
export function createXlsxSink(stream) {
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream,
    useSharedStrings: false,
    useStyles: true,
  });
  const sheets = new Map();
  return {
    addSheet(name, headers) {
      const sheet = workbook.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
      sheet.columns = headers.map((header, i) => ({
        header,
        key: `c${i}`,
        width: Math.min(60, Math.max(12, header.length + 3)),
      }));
      sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
      const head = sheet.getRow(1);
      head.font = { bold: true };
      head.commit();
      sheets.set(name, sheet);
    },
    addRow(name, values) {
      sheets.get(name).addRow(values).commit();
    },
    async flush() {},
    async finish() {
      for (const sheet of sheets.values()) sheet.commit();
      await workbook.commit();
    },
  };
}

/** Satu sel CSV (RFC 4180). Teks sudah disanitasi formula injection oleh pembentuk baris. */
export function csvCell(value) {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const UTF8_BOM = String.fromCharCode(0xfeff);

export const csvLine = (values) => `${values.map(csvCell).join(',')}\r\n`;

/**
 * CSV satu sheet ke `res` (UTF-8 dengan BOM agar Excel membaca huruf non-ASCII dengan benar).
 * Baris sheet lain diabaikan; `flush()` menunggu `drain` bila buffer masih penuh.
 * Status dibaca langsung dari `res.writableNeedDrain`, bukan flag yang dicatat saat menulis:
 * `drain` bisa terjadi selagi service menunggu query DB, dan menunggunya lagi = menggantung.
 */
export function createCsvSink(res, sheetName) {
  return {
    addSheet(name, headers) {
      if (name === sheetName) res.write(`${UTF8_BOM}${csvLine(headers)}`);
    },
    addRow(name, values) {
      if (name === sheetName) res.write(csvLine(values));
    },
    async flush() {
      if (res.writableNeedDrain && !res.destroyed) {
        await Promise.race([once(res, 'drain'), once(res, 'close')]);
      }
      // Klien memutus unduhan: hentikan ekspor (transaksi baca di-ROLLBACK).
      if (res.destroyed) throw new Error('EXPORT_ABORTED');
    },
    async finish() {},
  };
}
