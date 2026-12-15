import {
  TENDENCY_CODES,
  TENDENCY_DESCRIPTION,
  TENDENCY_LABEL,
  TENDENCY_VARIABLES,
  VARIABLES,
} from '@survei/shared/profile/config.js';

import { banner, box, fill, headerRow, section, setup, TINT, WHITE } from './excel-style.js';
import { GUIDE, REFERENCES } from './guide-content.js';
import { READING_SECTIONS } from './guide-reading.js';
import { textCell } from './sanitize.js';
import { newWorkbook } from './summary-workbook.js';

/**
 * Panduan 6 kecenderungan belanja (.xlsx) tanpa data responden. `questions` = Map kode soal →
 * teks soal yang sedang aktif, agar pernyataan di panduan sama dengan yang dibaca responden.
 */
const SHEET_NAME = {
  H: '1_Pemburu_harga',
  K: '2_Kualitas_kebutuhan',
  S: '3_Ulasan_informasi',
  I: '4_Impulsif',
  W: '5_Waspada',
  P: '6_Percaya_praktis',
};
const WRAP = { vertical: 'top', wrapText: true };
const LINE_HEIGHT = 15;

/** Tinggi baris ditaksir dari panjang teks karena Excel tidak menghitung ulang sendiri. */
function fit(row, texts, widths) {
  const lines = texts.map((t, i) => Math.max(1, Math.ceil(String(t).length / (widths[i] * 1.05))));
  row.height = Math.max(18, Math.max(...lines) * LINE_HEIGHT + 4);
}

function addRows(sheet, widths, rows, { boldFirst = false } = {}) {
  rows.forEach((values, index) => {
    const row = sheet.addRow(values.map(textCell));
    values.forEach((_, i) => {
      Object.assign(row.getCell(i + 1), {
        alignment: WRAP,
        border: box,
        fill: fill(index % 2 ? TINT : WHITE),
        font: { bold: boldFirst && i === 0 },
      });
    });
    fit(row, values, widths);
  });
}

/** Satu teks selebar tabel (arti, tafsiran). */
function paragraph(sheet, widths, text, background = WHITE) {
  const row = sheet.addRow([textCell(text)]);
  sheet.mergeCells(row.number, 1, row.number, widths.length);
  Object.assign(row.getCell(1), { alignment: WRAP, border: box, fill: fill(background) });
  fit(row, [text], [widths.reduce((sum, w) => sum + w, 0) * 0.9]);
}

function newSheet(workbook, name, widths, title, subtitle) {
  const sheet = workbook.addWorksheet(name, { views: [{ showGridLines: false }] });
  setup(sheet, widths, { orientation: 'portrait', fitToHeight: 0 });
  banner(sheet, widths.length, title, subtitle);
  return sheet;
}

function readingSheet(workbook) {
  const widths = [24, 92];
  const sheet = newSheet(
    workbook,
    'Cara_Membaca',
    widths,
    'Panduan 6 kecenderungan belanja',
    'Survei Konsumen · tanpa data responden',
  );
  for (const { title, rows } of READING_SECTIONS) {
    section(sheet, widths.length, title);
    addRows(sheet, widths, rows, { boldFirst: true });
  }
}

function overviewSheet(workbook) {
  const widths = [30, 100, 16];
  const sheet = newSheet(
    workbook,
    'Ringkasan_6_Tipe',
    widths,
    'Ringkasan 6 kecenderungan',
    'Penjelasan lengkap tiap kecenderungan ada di sheet berikutnya',
  );
  sheet.addRow([]);
  headerRow(
    sheet.addRow(['Kecenderungan', 'Arti bila skornya tinggi', 'Dukungan jurnal']),
    widths.length,
  );
  const rows = TENDENCY_CODES.map((c) => [
    TENDENCY_LABEL[c],
    TENDENCY_DESCRIPTION[c],
    GUIDE[c].strength,
  ]);
  addRows(sheet, widths, rows, { boldFirst: true });
}

const scaleItems = (code, questions) =>
  TENDENCY_VARIABLES[code].flatMap((variable) => {
    const { label, likert } = VARIABLES.find((v) => v.code === variable);
    return likert.map((q) => [label, q, questions.get(q) ?? 'Soal tidak aktif']);
  });

function tendencySheet(workbook, code, questions) {
  const widths = [26, 16, 82];
  const { strength, sources, note } = GUIDE[code];
  const sheet = newSheet(
    workbook,
    SHEET_NAME[code],
    widths,
    TENDENCY_LABEL[code],
    `Dukungan jurnal: ${strength}`,
  );
  section(sheet, widths.length, 'Arti');
  paragraph(sheet, widths, TENDENCY_DESCRIPTION[code]);
  section(sheet, widths.length, 'Temuan jurnal');
  headerRow(sheet.addRow(['Sumber', 'Halaman PDF', 'Temuan']), widths.length);
  addRows(sheet, widths, sources, { boldFirst: true });
  section(sheet, widths.length, 'Tafsiran aplikasi dan batasnya');
  paragraph(sheet, widths, note, TINT);
  section(
    sheet,
    widths.length,
    'Soal yang menentukan skor (skala 1 = sangat tidak setuju, 6 = sangat setuju)',
  );
  headerRow(sheet.addRow(['Yang diukur', 'Kode soal', 'Pernyataan']), widths.length);
  addRows(sheet, widths, scaleItems(code, questions));
}

function referenceSheet(workbook) {
  const widths = [120];
  const sheet = newSheet(
    workbook,
    'Daftar_Pustaka',
    widths,
    'Daftar pustaka (APA 7)',
    'Hanya artikel yang dikutip. Nomor halaman mengacu pada berkas PDF artikel.',
  );
  sheet.addRow([]);
  addRows(
    sheet,
    widths,
    REFERENCES.map((r) => [r.apa]),
  );
}

export function buildGuideWorkbook({ questions }) {
  const workbook = newWorkbook();
  readingSheet(workbook);
  overviewSheet(workbook);
  for (const code of TENDENCY_CODES) tendencySheet(workbook, code, questions);
  referenceSheet(workbook);
  return workbook;
}
