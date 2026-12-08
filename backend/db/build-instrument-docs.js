/**
 * Bangkitkan docs/instrumen/kuesioner-60.md (untuk ditinjau) dan kuesioner-60.xlsx (format
 * template impor soal, untuk database yang sudah berisi soal lain) dari instrument-60.js.
 * Jalankan: pnpm instrumen:docs
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { CHOICE_LETTERS } from '@survei/shared/constants.js';
import { QUESTION_IMPORT_HEADERS } from '@survei/shared/validators/question-import.js';
import ExcelJS from 'exceljs';

import { INSTRUMENT_LIKERT_LABELS, INSTRUMENT_QUESTIONS } from './lib/instrument-60.js';

const OUT_DIR = fileURLToPath(new URL('../../docs/instrumen/', import.meta.url));

function markdown() {
  const lines = [
    '# Instrumen kuesioner 60 soal',
    '',
    'Sumber: Draf Kuesioner Perilaku Belanja Online (PDF dari pemilik). Berkas ini dibangkitkan',
    'dari `backend/db/lib/instrument-60.js` dengan `pnpm instrumen:docs`; jangan diedit manual.',
    '',
    `Jumlah: ${INSTRUMENT_QUESTIONS.length} soal, ` +
      `${INSTRUMENT_QUESTIONS.filter((q) => q.type === 'LIKERT').length} skala Likert, ` +
      `${INSTRUMENT_QUESTIONS.filter((q) => q.type === 'CHOICE').length} pilihan ganda.`,
    '',
    'Skala Likert: ' +
      Object.entries(INSTRUMENT_LIKERT_LABELS)
        .map(([n, label]) => `${n} = ${label}`)
        .join('; ') +
      '.',
    '',
    'Pilihan ganda: pilih satu. Opsi F adalah opsi "lain"; responden wajib menuliskan jawabannya',
    '(maks 200 karakter). Nilai tersimpan sebagai nomor opsi (A = 1 … F = 6) dan diekspor sebagai',
    'huruf, dengan kolom `Soal_<kode>_Lain` untuk isian teks.',
  ];
  let section = null;
  for (const q of INSTRUMENT_QUESTIONS) {
    if (q.section !== section) {
      section = q.section;
      if (lines[lines.length - 1] !== '') lines.push('');
      lines.push(`## ${section}`, '');
    }
    const kind = q.type === 'CHOICE' ? 'Pilihan ganda' : 'Skala Likert';
    const indent = ' '.repeat(`${q.order}. `.length);
    lines.push(`${q.order}. **${q.code}** (${kind}) ${q.text}`);
    if (q.type === 'CHOICE') {
      q.options.forEach((opt, i) => {
        const other = q.otherOption === i + 1 ? ' _(isian lain)_' : '';
        lines.push(`${indent}- ${CHOICE_LETTERS[i]}. ${opt}${other}`);
      });
    }
    const origin = q.origin ? `, tujuan asal: ${q.origin}` : '';
    lines.push(`${indent}- Butir sumber ${q.sourceItem}${origin}`, '');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

function importRow(q) {
  const row = {
    kode_soal: q.code,
    jenis: q.type === 'CHOICE' ? 'pilihan' : 'likert',
    bagian: q.section,
    teks_soal: q.text,
    reverse_coded: 'tidak',
    attention_check: 'tidak',
    nilai_diharapkan: '',
    aktif: 'ya',
  };
  if (q.type === 'CHOICE') {
    q.options.forEach((opt, i) => {
      row[`opsi_${CHOICE_LETTERS[i].toLowerCase()}`] = opt;
    });
    row.opsi_lain = CHOICE_LETTERS[q.otherOption - 1];
  } else {
    for (const [n, label] of Object.entries(INSTRUMENT_LIKERT_LABELS)) row[`label_${n}`] = label;
  }
  return row;
}

async function workbook() {
  const wb = new ExcelJS.Workbook();
  // Tanggal tetap agar berkas yang dibangkitkan ulang tidak berubah tanpa alasan.
  wb.created = new Date('2026-12-08T00:00:00Z');
  wb.modified = wb.created;
  const ws = wb.addWorksheet('Soal');
  ws.columns = QUESTION_IMPORT_HEADERS.map((h) => ({ header: h, key: h, width: 18 }));
  for (const q of INSTRUMENT_QUESTIONS) ws.addRow(importRow(q));
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  return wb.xlsx.writeBuffer();
}

await writeFile(`${OUT_DIR}kuesioner-60.md`, markdown());
await writeFile(`${OUT_DIR}kuesioner-60.xlsx`, Buffer.from(await workbook()));
console.log(`[instrumen] ${INSTRUMENT_QUESTIONS.length} soal → docs/instrumen/`);
