import { GENDER_LABEL, INCOME_RANGE_LABEL } from '@survei/shared/constants.js';
import { TYPE_KEYS, TYPE_LABEL } from '@survei/shared/profile/aggregate.js';
import {
  AGE_BANDS,
  SMALL_GROUP_N,
  TENDENCY_CODES,
  TENDENCY_LABEL,
} from '@survei/shared/profile/config.js';
import { formatWibDateTime } from '@survei/shared/time.js';
import ExcelJS from 'exceljs';

import {
  banner,
  BLUE,
  box,
  fill,
  headerRow,
  MUTED,
  section,
  setup,
  TINT,
  WHITE,
} from './excel-style.js';
import { numberCell, textCell } from './sanitize.js';
import { addRespondentList } from './summary-list.js';

/**
 * Ekspor rangkuman (bukan data mentah): buku kerja dashboard (file ini) dan per responden
 * (summary-respondent.js) dibentuk dari hasil service, jadi fungsi murni dan mudah diuji. Semua
 * sel teks lewat `textCell` (anti formula injection). Rangkuman dari dashboard tanpa data
 * pribadi; rangkuman dari menu "Data & Ekspor" menambah sheet Daftar_Responden berisi nama.
 */
const GROUP_BY_LABEL = {
  none: 'Tanpa pengelompokan',
  gender: 'Jenis kelamin',
  pendapatan: 'Pendapatan',
  usia: 'Kelompok usia',
  gender_usia: 'Jenis kelamin dan usia',
};
export const STATUS_LABEL = {
  REGISTERED: 'Terdaftar',
  SURVEYING: 'Mengisi survei',
  SHOPPING: 'Berbelanja',
  COMPLETED: 'Selesai',
};
export const NOTE_DRAFT =
  'Aturan pemetaan tipe pembeli masih draf untuk ditinjau peneliti; baca sebagai pola awal, bukan kesimpulan.';

export const num = (value) => (value === null || value === undefined ? null : Number(value));
const round1 = (n) => Math.round(n * 10) / 10;
const percentOf = (n, total) => (total === 0 ? 0 : Math.round((n / total) * 100));

export function newWorkbook() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Survei Konsumen';
  return workbook;
}

function filterText(filters) {
  const parts = [];
  if (filters.gender)
    parts.push(`Jenis kelamin: ${GENDER_LABEL[filters.gender] ?? filters.gender}`);
  if (filters.pendapatan) {
    parts.push(`Pendapatan: ${INCOME_RANGE_LABEL[filters.pendapatan] ?? filters.pendapatan}`);
  }
  if (filters.usia) {
    parts.push(`Usia: ${AGE_BANDS.find((b) => b.key === filters.usia)?.label ?? filters.usia}`);
  }
  return parts.length ? parts.join('; ') : 'Semua responden selesai';
}

/** Tabel bergaris: judul bagian, baris judul kolom biru, isi berselang warna. */
function table(sheet, columns, title, head, rows) {
  section(sheet, columns, title);
  headerRow(sheet.addRow(head), head.length);
  for (const [i, values] of rows.entries()) {
    const row = sheet.addRow(values);
    for (let c = 1; c <= head.length; c += 1) {
      Object.assign(row.getCell(c), {
        border: box,
        fill: fill(i % 2 ? TINT : WHITE),
        alignment: { vertical: 'middle', horizontal: c === 1 ? 'left' : 'right', wrapText: true },
      });
    }
  }
}

/** Pasangan label–nilai di bawah banner (filter, waktu ekspor). */
function infoRow(sheet, label, value) {
  const row = sheet.addRow([label, value]);
  sheet.mergeCells(row.number, 2, row.number, 3);
  row.getCell(1).font = { color: { argb: MUTED } };
  row.getCell(2).alignment = { wrapText: true, vertical: 'top' };
  row.getCell(1).alignment = { vertical: 'top' };
}

function overviewSheet(workbook, { stats, exportedAt, filterLabel }) {
  const sheet = workbook.addWorksheet('Ringkasan', { views: [{ showGridLines: false }] });
  setup(sheet, [52, 18, 18], { orientation: 'portrait', fitToHeight: 0 });
  banner(sheet, 3, 'Rangkuman survei konsumen', 'Survei Konsumen · responden pratinjau tidak ikut');
  sheet.addRow([]);
  infoRow(sheet, 'Filter', textCell(filterLabel));
  infoRow(sheet, 'Diekspor (WIB)', formatWibDateTime(exportedAt));

  const { total, completed, dupFlag, attentionCheckFailed } = stats.respondents;
  const duration =
    stats.averageDurationSeconds === null ? null : round1(stats.averageDurationSeconds / 60);
  table(
    sheet,
    3,
    'Progres',
    ['Keterangan', 'Jumlah', 'Persen (%)'],
    [
      ['Responden mendaftar', numberCell(total), numberCell(total === 0 ? 0 : 100)],
      ['Responden selesai', numberCell(completed), numberCell(percentOf(completed, total))],
      ['Persen selesai (%)', numberCell(percentOf(completed, total)), null],
      [
        'Belum selesai',
        numberCell(total - completed),
        numberCell(percentOf(total - completed, total)),
      ],
      ['Rata-rata durasi sampai selesai (menit)', numberCell(duration), null],
    ],
  );
  const f = stats.funnel;
  table(
    sheet,
    3,
    'Tahap pengisian',
    ['Tahap', 'Jumlah', 'Persen (%)'],
    [
      ['Mendaftar', f.registered],
      ['Selesai survei', f.surveyDone],
      ['Mengisi keranjang', f.cartFilled],
      ['Checkout', f.completed],
    ].map(([label, n]) => [label, numberCell(n), numberCell(percentOf(n, f.registered))]),
  );
  table(
    sheet,
    3,
    'Kualitas data',
    ['Keterangan', 'Jumlah', 'Persen (%)'],
    [
      ['Flag duplikat', dupFlag],
      ['Gagal cek perhatian', attentionCheckFailed],
      ['Perlu ditinjau (terlalu cepat, gagal cek, atau duplikat)', stats.quality.total],
    ].map(([label, n]) => [label, numberCell(n), numberCell(percentOf(n, total))]),
  );
}

const groupLabel = (g) => textCell(g.small ? `${g.label} (sampel kecil)` : g.label);

function typeSheet(workbook, profile, filterLabel) {
  const columns = 2 + Math.max(TYPE_KEYS.length, TENDENCY_CODES.length);
  const sheet = workbook.addWorksheet('Tipe_Pembeli', { views: [{ showGridLines: false }] });
  setup(sheet, [34, 10, ...TYPE_KEYS.map(() => 16)], {
    orientation: 'landscape',
    fitToHeight: 0,
  });
  banner(sheet, columns, 'Sebaran tipe pembeli', textCell(`Filter: ${filterLabel}`));
  const distribution = [...profile.overall.distribution]
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((d) => [textCell(TYPE_LABEL[d.key] ?? d.key), numberCell(d.count), numberCell(d.percent)]);
  table(
    sheet,
    3,
    `Sebaran tipe pembeli. ${filterLabel}`,
    ['Tipe', 'Jumlah', 'Persen (%)'],
    [
      ...distribution,
      ['Belum cukup data (tidak masuk persen)', numberCell(profile.overall.insufficient), null],
      ['Total responden dihitung', numberCell(profile.total), null],
    ],
  );
  if (profile.groups.length) {
    table(
      sheet,
      columns,
      `Persen tipe pembeli per baris, menurut ${GROUP_BY_LABEL[profile.groupBy].toLowerCase()}`,
      ['Kelompok', 'n', ...TYPE_KEYS.map((k) => `${TYPE_LABEL[k]} (%)`)],
      profile.groups.map((g) => [
        groupLabel(g),
        numberCell(g.n),
        ...TYPE_KEYS.map((k) => numberCell(g.distribution.find((d) => d.key === k)?.percent ?? 0)),
      ]),
    );
  }
  table(
    sheet,
    columns,
    'Rata-rata skor kecenderungan (0-100)',
    ['Kelompok', 'n', ...TENDENCY_CODES.map((c) => TENDENCY_LABEL[c])],
    [profile.overall, ...profile.groups].map((g) => [
      groupLabel(g),
      numberCell(g.n),
      ...TENDENCY_CODES.map((c) => numberCell(g.means[c])),
    ]),
  );
}

function notesSheet(workbook, profile, flaggedNote) {
  const sheet = workbook.addWorksheet('Catatan', { views: [{ showGridLines: false }] });
  setup(sheet, [110], { orientation: 'portrait', fitToHeight: 0 });
  const title = sheet.addRow(['Catatan membaca rangkuman']);
  title.getCell(1).font = { bold: true, size: 12, color: { argb: BLUE } };
  const flagged =
    flaggedNote ??
    (profile.includeFlagged
      ? 'Respons bermasalah (duplikat, gagal cek perhatian, terlalu cepat) ikut dihitung.'
      : `Respons bermasalah dikecualikan dari hitungan tipe pembeli (${profile.excludedFlagged} responden).`);
  for (const text of [
    NOTE_DRAFT,
    flagged,
    `Kelompok dengan responden kurang dari ${SMALL_GROUP_N} diberi tanda "sampel kecil".`,
    'Responden pratinjau tidak ikut. Data lengkap per responden ada di ekspor Excel 8 sheet.',
  ]) {
    const row = sheet.addRow([text]);
    row.getCell(1).alignment = { wrapText: true, vertical: 'top' };
  }
}

/**
 * Rangkuman. `stats` berbentuk hasil getDashboardStats, `profile` hasil getProfileStats atau
 * summarizeProfiles. Dari menu "Data & Ekspor": `filterLabel` (rincian filter), `flaggedNote`,
 * dan `respondents` (baris sheet Daftar_Responden).
 */
export function buildDashboardSummary({
  stats,
  profile,
  filters = {},
  exportedAt,
  filterLabel = filterText(filters),
  flaggedNote,
  respondents,
}) {
  const workbook = newWorkbook();
  overviewSheet(workbook, { stats, exportedAt, filterLabel });
  if (respondents) addRespondentList(workbook, respondents, STATUS_LABEL);
  typeSheet(workbook, profile, filterLabel);
  notesSheet(workbook, profile, flaggedNote);
  return workbook;
}
