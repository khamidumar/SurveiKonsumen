import { once } from 'node:events';

import ExcelJS from 'exceljs';

import { box, HEADER_STYLE, RUPIAH } from './excel-style.js';

/** Kolom uang (integer Rupiah): diberi format tampilan `Rp 1.250.000`, nilainya tetap angka. */
const MONEY_HEADER =
  /^(Saldo_Awal|Total_Belanja|Total_Ongkir|Sisa_Saldo|Harga_Normal|Harga_Diskon|Harga_Final|Subtotal|Ongkir)$/;
/** Baris yang ditahan per sheet untuk mengukur lebar kolom sebelum sheet mulai ditulis. */
const SAMPLE_ROWS = 200;
const MAX_WIDTH = 60;
const CELL_STYLE = { border: box, alignment: { vertical: 'top', wrapText: true } };
const MONEY_STYLE = { ...CELL_STYLE, numFmt: RUPIAH };

function columnWidths(headers, rows, money) {
  return headers.map((header, i) => {
    let longest = header.length;
    for (const row of rows) longest = Math.max(longest, String(row[i] ?? '').length);
    // Format Rupiah menambah "Rp " dan titik ribuan. Kali 1,1: huruf Calibri tidak sama lebar,
    // tanpa cadangan ini teks panjang terlipat dan baris jadi dua kali tinggi.
    const extra = money[i] ? 5 : 0;
    return Math.min(MAX_WIDTH, Math.max(8, Math.ceil(longest * 1.1) + extra + 2));
  });
}

/**
 * Sink ekspor: `addSheet(name, headers)`, `addRow(name, values)`, `flush()`, `finish()`.
 * Service ekspor tidak tahu formatnya (xlsx streaming atau CSV satu sheet).
 * Xlsx: header biru di baris 1 (beku + saring), garis sel, Rupiah di kolom uang. Lebar kolom
 * diukur dari baris pertama yang ditahan sebentar, karena lebar harus ditulis sebelum baris.
 */
export function createXlsxSink(stream) {
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream,
    useSharedStrings: false,
    useStyles: true,
  });
  const sheets = new Map();

  function writeRow(entry, values) {
    const row = entry.sheet.addRow(values);
    entry.headers.forEach((_, i) => {
      Object.assign(row.getCell(i + 1), entry.money[i] ? MONEY_STYLE : CELL_STYLE);
    });
    row.commit();
  }

  /** Sheet dibuka berurutan: urutan di berkas = urutan addWorksheet. */
  function open(target) {
    for (const entry of sheets.values()) {
      openOne(entry);
      if (entry === target) return;
    }
  }

  function openOne(entry) {
    if (entry.sheet) return;
    const { name, headers, pending, money } = entry;
    const sheet = workbook.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
    const widths = columnWidths(headers, pending, money);
    sheet.columns = headers.map((header, i) => ({ header, key: `c${i}`, width: widths[i] }));
    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
    const head = sheet.getRow(1);
    headers.forEach((_, i) => Object.assign(head.getCell(i + 1), HEADER_STYLE));
    head.height = 30;
    head.commit();
    entry.sheet = sheet;
    for (const values of pending) writeRow(entry, values);
    entry.pending = [];
  }

  return {
    addSheet(name, headers) {
      const money = headers.map((header) => MONEY_HEADER.test(header));
      sheets.set(name, { name, headers, money, pending: [], sheet: null });
    },
    addRow(name, values) {
      const entry = sheets.get(name);
      if (entry.sheet) {
        writeRow(entry, values);
        return;
      }
      entry.pending.push(values);
      if (entry.pending.length >= SAMPLE_ROWS) open(entry);
    },
    async flush() {},
    async finish() {
      for (const entry of sheets.values()) openOne(entry);
      for (const entry of sheets.values()) entry.sheet.commit();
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
