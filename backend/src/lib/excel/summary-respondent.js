import {
  GENDER_LABEL,
  INCOME_RANGE_LABEL,
  PAYLATER_LABEL,
  PRODUCT_CRITERIA_LABEL,
} from '@survei/shared/constants.js';
import {
  LEVEL_LABEL,
  TENDENCY_CODES,
  TENDENCY_DESCRIPTION,
  TENDENCY_LABEL,
} from '@survei/shared/profile/config.js';
import { levelOf } from '@survei/shared/profile/score.js';
import { formatWibDateTime } from '@survei/shared/time.js';

import {
  banner,
  BLUE,
  bottomLine,
  fill,
  INK,
  MUTED,
  NOTE_FONT,
  RUPIAH,
  section,
  setup,
  style,
  TINT,
  WHITE,
  wide,
} from './excel-style.js';
import { numberCell, textCell } from './sanitize.js';
import { newWorkbook, NOTE_DRAFT, num, STATUS_LABEL } from './summary-workbook.js';

/**
 * Rangkuman satu responden: satu halaman A4 siap cetak (Ringkasan) dan tabel belanja.
 * Memuat nama (permintaan pemilik), tanpa tanggal lahir. Semua teks dari data lewat `textCell`.
 */
const GOOD = { bg: 'FFE3F4E8', fg: 'FF166534' };
const BAD = { bg: 'FFFBE4E2', fg: 'FF9F1D14' };
const BAR_SLOTS = 10;

const money = (value) => numberCell(num(value));

/** Tiga angka utama: label kecil di atas nilai besar. Sisa saldo memakai kolom C:D. */
function keyFigures(sheet, { profile, order }) {
  sheet.addRow([]);
  const labels = sheet.addRow(['Tipe pembeli', 'Total bayar', 'Sisa saldo']);
  const values = sheet.addRow([
    profile.type.kind === 'MIXED' ? 'Campuran' : textCell(profile.type.label),
    order ? money(order.totalBelanja) : '-',
    order ? money(order.sisaSaldo) : '-',
  ]);
  for (const row of [labels, values]) {
    sheet.mergeCells(row.number, 3, row.number, 4);
    style(row, 4, {
      fill: fill(TINT),
      // Tanpa rata kiri eksplisit, angka jatuh ke kanan sel dan menjauh dari labelnya.
      alignment: { vertical: 'middle', horizontal: 'left', wrapText: true, indent: 1 },
    });
  }
  style(labels, 4, { font: { size: 9, color: { argb: MUTED } } });
  style(values, 4, { font: { bold: true, size: 14, color: { argb: INK } } });
  for (const c of [2, 3]) values.getCell(c).numFmt = RUPIAH;
  values.height = 36;
  // Arti tipe; tipe campuran menulis keduanya beserta namanya. Sel gabungan tidak menyesuaikan
  // tinggi sendiri, jadi tinggi baris ditetapkan untuk dua baris teks.
  const mixed = profile.type.kind === 'MIXED';
  for (const code of profile.type.codes) {
    const description = TENDENCY_DESCRIPTION[code];
    wide(sheet, 4, mixed ? `${TENDENCY_LABEL[code]}: ${description}` : description, {
      height: 32,
      font: { italic: true, color: { argb: MUTED } },
      alignment: { wrapText: true, vertical: 'top', indent: 1 },
    });
  }
}

function profileBlock(sheet, r, profile) {
  section(sheet, 4, 'Profil');
  const kriteria = PRODUCT_CRITERIA_LABEL[profile.kriteriaDominan] ?? profile.kriteriaDominan;
  const pairs = [
    [
      'ID responden',
      textCell(r.idResponden),
      'Status',
      textCell(STATUS_LABEL[r.status] ?? r.status),
    ],
    ['Nama', textCell(r.nama), 'Usia (tahun)', numberCell(r.usia)],
    [
      'Jenis kelamin',
      textCell(GENDER_LABEL[r.gender] ?? null),
      'Pendapatan per bulan',
      textCell(INCOME_RANGE_LABEL[r.pendapatan] ?? null),
    ],
    [
      'Pengalaman PayLater',
      textCell(PAYLATER_LABEL[r.paylater] ?? null),
      'Kriteria produk dominan',
      textCell(kriteria ?? '-'),
    ],
  ];
  for (const values of pairs) {
    const row = sheet.addRow(values);
    style(row, 4, {
      border: bottomLine,
      alignment: { vertical: 'top', horizontal: 'left', wrapText: true },
    });
    for (const c of [1, 3]) row.getCell(c).font = { color: { argb: MUTED } };
  }
}

/** Skor tertinggi dulu; yang belum cukup data di akhir. Batang teks agar sama di semua aplikasi. */
function tendencyTable(sheet, tendencies) {
  section(sheet, 4, 'Kecenderungan belanja');
  const head = sheet.addRow(['Kecenderungan', 'Skor (0-100)', 'Tingkat', 'Grafik']);
  style(head, 4, { font: { bold: true }, border: bottomLine });
  const sorted = TENDENCY_CODES.map((code) => ({ code, score: tendencies[code].score })).sort(
    (a, b) => (b.score ?? -1) - (a.score ?? -1),
  );
  for (const { code, score } of sorted) {
    const filled = Math.round((score ?? 0) / (100 / BAR_SLOTS));
    const row = sheet.addRow([
      TENDENCY_LABEL[code],
      numberCell(score) ?? '-',
      LEVEL_LABEL[levelOf(score)] ?? '-',
      score === null ? '-' : '█'.repeat(filled) + '░'.repeat(BAR_SLOTS - filled),
    ]);
    style(row, 4, { border: bottomLine });
    row.getCell(2).numFmt = '0';
    row.getCell(2).alignment = { horizontal: 'left' };
    row.getCell(4).font = { color: { argb: BLUE } };
  }
}

function qualityBlock(sheet, r) {
  section(sheet, 4, 'Kualitas data');
  const attention = r.attentionPassed === null ? '-' : r.attentionPassed ? 'Lulus' : 'Gagal';
  const row = sheet.addRow(['Duplikat', r.dupFlag ? 'Ya' : 'Tidak', 'Cek perhatian', attention]);
  const badge = (cell, bad) => {
    const tone = bad ? BAD : GOOD;
    cell.fill = fill(tone.bg);
    cell.font = { bold: true, color: { argb: tone.fg } };
    cell.alignment = { horizontal: 'center' };
  };
  badge(row.getCell(2), r.dupFlag);
  if (r.attentionPassed !== null) badge(row.getCell(4), !r.attentionPassed);
}

function overviewSheet(workbook, detail, exportedAt) {
  const { respondent: r, profile } = detail;
  const sheet = workbook.addWorksheet('Ringkasan', { views: [{ showGridLines: false }] });
  setup(sheet, [30, 24, 24, 26], { orientation: 'portrait', fitToHeight: 1 });
  banner(
    sheet,
    4,
    `Rangkuman Responden ${r.idResponden}`,
    `Survei Konsumen · diekspor ${formatWibDateTime(exportedAt)} WIB`,
  );
  keyFigures(sheet, detail);
  profileBlock(sheet, r, profile);
  tendencyTable(sheet, profile.tendencies);
  qualityBlock(sheet, r);
  sheet.addRow([]);
  wide(sheet, 4, NOTE_DRAFT, {
    font: NOTE_FONT,
    alignment: { wrapText: true, vertical: 'top' },
    height: 30,
  });
}

function orderSummary(sheet, order) {
  section(sheet, 8, 'Ringkasan belanja (Rupiah)');
  const lines = [
    ['Saldo awal', money(order.saldoAwal)],
    ['Total barang', numberCell(num(order.totalBelanja) - num(order.totalOngkir))],
    ['Total ongkir', money(order.totalOngkir)],
    ['Total bayar', money(order.totalBelanja)],
    ['Sisa saldo', money(order.sisaSaldo)],
    ['Jumlah item', numberCell(order.jumlahItem)],
    ['Kategori dominan', textCell(order.kategoriDominan)],
  ];
  for (const [label, value] of lines) {
    const row = sheet.addRow([label, value]);
    style(row, 2, { border: bottomLine });
    row.getCell(2).alignment = { horizontal: 'right' };
    if (label !== 'Jumlah item') row.getCell(2).numFmt = RUPIAH;
    if (label === 'Total bayar') row.font = { bold: true };
  }
}

function itemTable(sheet, items) {
  section(sheet, 8, 'Barang dibeli');
  const head = sheet.addRow([
    'Kode',
    'Nama produk',
    'Kategori',
    'Kriteria',
    'Qty',
    'Harga satuan (Rp)',
    'Subtotal (Rp)',
    'Ongkir (Rp)',
  ]);
  style(head, 8, {
    fill: fill(BLUE),
    font: { bold: true, color: { argb: WHITE } },
    alignment: { vertical: 'middle' },
  });
  head.height = 20;
  const line = (values, props) => {
    const row = sheet.addRow(values);
    style(row, 8, { border: bottomLine, alignment: { vertical: 'top', wrapText: true }, ...props });
    for (const c of [6, 7, 8]) row.getCell(c).numFmt = RUPIAH;
    return row;
  };
  for (const i of items) {
    line([
      textCell(i.kode),
      textCell(i.nama),
      textCell(i.kategori),
      textCell(PRODUCT_CRITERIA_LABEL[i.kriteria] ?? i.kriteria),
      numberCell(i.qty),
      money(i.hargaFinal),
      money(i.subtotal),
      money(i.ongkir),
    ]);
  }
  const sum = (key) => numberCell(items.reduce((total, i) => total + num(i[key]), 0));
  line(['Total', null, null, null, sum('qty'), null, sum('subtotal'), sum('ongkir')], {
    font: { bold: true },
    fill: fill(TINT),
  });
  return head.number;
}

function shopSheet(workbook, { respondent: r, order }) {
  const sheet = workbook.addWorksheet('Belanja', { views: [{ showGridLines: false }] });
  setup(sheet, [20, 40, 18, 28, 7, 18, 16, 14], { orientation: 'landscape', fitToHeight: 0 });
  banner(sheet, 8, `Belanja ${r.idResponden}`, 'Harga dan saldo dalam Rupiah (uang simulasi)');
  if (!order) {
    sheet.addRow([]);
    wide(sheet, 8, 'Responden ini belum checkout.');
    return;
  }
  orderSummary(sheet, order);
  const headRow = itemTable(sheet, order.items);
  sheet.views = [{ state: 'frozen', ySplit: headRow, showGridLines: false }];
  sheet.pageSetup.printTitlesRow = `${headRow}:${headRow}`;
}

/** `detail` = hasil getRespondentDetail. */
export function buildRespondentSummary({ detail, exportedAt }) {
  const workbook = newWorkbook();
  overviewSheet(workbook, detail, exportedAt);
  shopSheet(workbook, detail);
  return workbook;
}
