import {
  GENDER_LABEL,
  INCOME_RANGE_LABEL,
  PAYLATER_LABEL,
  PRODUCT_CRITERIA_LABEL,
} from '@survei/shared/constants.js';
import { TYPE_KEYS, TYPE_LABEL } from '@survei/shared/profile/aggregate.js';
import {
  AGE_BANDS,
  SMALL_GROUP_N,
  TENDENCY_CODES,
  TENDENCY_LABEL,
} from '@survei/shared/profile/config.js';
import { formatWibDateTime } from '@survei/shared/time.js';
import ExcelJS from 'exceljs';

import { numberCell, textCell } from './sanitize.js';

/**
 * Ekspor rangkuman (bukan data mentah): dua buku kerja kecil yang dibentuk dari hasil service,
 * jadi fungsi murni dan mudah diuji. Semua sel teks lewat `textCell` (anti formula injection);
 * uang selalu integer Rupiah. Rangkuman dashboard tanpa data pribadi; rangkuman responden memuat nama tetapi tanpa tanggal lahir.
 */
const GROUP_BY_LABEL = {
  none: 'Tanpa pengelompokan',
  gender: 'Jenis kelamin',
  pendapatan: 'Pendapatan',
  usia: 'Kelompok usia',
  gender_usia: 'Jenis kelamin dan usia',
};
const STATUS_LABEL = {
  REGISTERED: 'Terdaftar',
  SURVEYING: 'Mengisi survei',
  SHOPPING: 'Berbelanja',
  COMPLETED: 'Selesai',
};
const NOTE_DRAFT =
  'Aturan pemetaan tipe pembeli masih draf untuk ditinjau peneliti; baca sebagai pola awal, bukan kesimpulan.';

const num = (value) => (value === null || value === undefined ? null : Number(value));
const round1 = (n) => Math.round(n * 10) / 10;

/** Tambah baris; baris pertama tiap blok bisa ditebalkan lewat `bold`. */
function addRows(sheet, rows, { boldRows = [] } = {}) {
  for (const [i, values] of rows.entries()) {
    const row = sheet.addRow(values);
    if (boldRows.includes(i)) row.font = { bold: true };
  }
}

function newSheet(workbook, name, widths) {
  const sheet = workbook.addWorksheet(name);
  sheet.columns = widths.map((width) => ({ width }));
  return sheet;
}

function newWorkbook() {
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

/**
 * Rangkuman dashboard. `stats` = hasil getDashboardStats, `profile` = hasil getProfileStats
 * (sudah memakai filter yang sama), `filters` = filter yang dipakai.
 */
export function buildDashboardSummary({ stats, profile, filters, exportedAt }) {
  const workbook = newWorkbook();
  const total = stats.respondents.total;
  const completed = stats.respondents.completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  const f = stats.funnel;
  const duration =
    stats.averageDurationSeconds === null ? null : round1(stats.averageDurationSeconds / 60);

  const ringkasan = newSheet(workbook, 'Ringkasan', [38, 22, 22]);
  addRows(
    ringkasan,
    [
      ['Rangkuman survei konsumen'],
      ['Diekspor (WIB)', formatWibDateTime(exportedAt)],
      [],
      ['Progres', 'Nilai'],
      ['Responden mendaftar', numberCell(total)],
      ['Responden selesai', numberCell(completed)],
      ['Persen selesai (%)', numberCell(percent)],
      ['Belum selesai', numberCell(total - completed)],
      ['Rata-rata durasi sampai selesai (menit)', numberCell(duration)],
      [],
      ['Tahap pengisian', 'Jumlah'],
      ['Mendaftar', numberCell(f.registered)],
      ['Selesai survei', numberCell(f.surveyDone)],
      ['Mengisi keranjang', numberCell(f.cartFilled)],
      ['Checkout', numberCell(f.completed)],
      [],
      ['Kualitas data', 'Jumlah'],
      ['Flag duplikat', numberCell(stats.respondents.dupFlag)],
      ['Gagal cek perhatian', numberCell(stats.respondents.attentionCheckFailed)],
      ['Perlu ditinjau (terlalu cepat, gagal cek, atau duplikat)', numberCell(stats.quality.total)],
    ],
    { boldRows: [0, 3, 10, 16] },
  );

  const tipe = newSheet(workbook, 'Tipe_Pembeli', [34, 10, ...TYPE_KEYS.map(() => 16)]);
  const rows = [];
  const bold = [];
  const add = (values, isBold = false) => {
    if (isBold) bold.push(rows.length);
    rows.push(values);
  };
  const groupLabel = (g) => textCell(g.small ? `${g.label} (sampel kecil)` : g.label);

  add([`Sebaran tipe pembeli. ${filterText(filters)}`], true);
  add(['Tipe', 'Jumlah', 'Persen (%)'], true);
  for (const d of [...profile.overall.distribution]
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)) {
    add([textCell(TYPE_LABEL[d.key] ?? d.key), numberCell(d.count), numberCell(d.percent)]);
  }
  add(['Belum cukup data (tidak masuk persen)', numberCell(profile.overall.insufficient), null]);
  add(['Total responden dihitung', numberCell(profile.total), null]);
  if (profile.groups.length) {
    add([]);
    add(
      [`Persen tipe pembeli per baris, menurut ${GROUP_BY_LABEL[profile.groupBy].toLowerCase()}`],
      true,
    );
    add(['Kelompok', 'n', ...TYPE_KEYS.map((k) => `${TYPE_LABEL[k]} (%)`)], true);
    for (const g of profile.groups) {
      add([
        groupLabel(g),
        numberCell(g.n),
        ...TYPE_KEYS.map((k) => numberCell(g.distribution.find((d) => d.key === k)?.percent ?? 0)),
      ]);
    }
  }
  add([]);
  add(['Rata-rata skor kecenderungan (0-100)'], true);
  add(['Kelompok', 'n', ...TENDENCY_CODES.map((c) => TENDENCY_LABEL[c])], true);
  for (const g of [profile.overall, ...profile.groups]) {
    add([groupLabel(g), numberCell(g.n), ...TENDENCY_CODES.map((c) => numberCell(g.means[c]))]);
  }
  addRows(tipe, rows, { boldRows: bold });

  const catatan = newSheet(workbook, 'Catatan', [110]);
  addRows(catatan, [
    ['Catatan membaca rangkuman'],
    [NOTE_DRAFT],
    [
      profile.includeFlagged
        ? 'Respons bermasalah (duplikat, gagal cek perhatian, terlalu cepat) ikut dihitung.'
        : `Respons bermasalah dikecualikan dari hitungan tipe pembeli (${profile.excludedFlagged} responden).`,
    ],
    [`Kelompok dengan responden kurang dari ${SMALL_GROUP_N} diberi tanda "sampel kecil".`],
    ['Responden pratinjau tidak ikut. Data lengkap per responden ada di ekspor Excel 8 sheet.'],
  ]);
  catatan.getRow(1).font = { bold: true };
  return workbook;
}

/** Rangkuman satu responden. `detail` = hasil getRespondentDetail. Memuat nama (permintaan pemilik), tanpa tanggal lahir. */
export function buildRespondentSummary({ detail, exportedAt }) {
  const workbook = newWorkbook();
  const { respondent: r, profile, order } = detail;
  const overview = newSheet(workbook, 'Ringkasan', [34, 30]);
  addRows(
    overview,
    [
      [`Rangkuman responden ${r.idResponden}`],
      ['Diekspor (WIB)', formatWibDateTime(exportedAt)],
      [],
      ['Profil', 'Nilai'],
      ['ID responden', textCell(r.idResponden)],
      ['Nama', textCell(r.nama)],
      ['Status', textCell(STATUS_LABEL[r.status] ?? r.status)],
      ['Usia (tahun)', numberCell(r.usia)],
      ['Jenis kelamin', textCell(GENDER_LABEL[r.gender] ?? null)],
      ['Pendapatan per bulan', textCell(INCOME_RANGE_LABEL[r.pendapatan] ?? null)],
      ['Pengalaman PayLater', textCell(PAYLATER_LABEL[r.paylater] ?? null)],
      ['Duplikat', r.dupFlag ? 'Ya' : 'Tidak'],
      ['Cek perhatian', r.attentionPassed === null ? '-' : r.attentionPassed ? 'Lulus' : 'Gagal'],
      [],
      ['Tipe pembeli', textCell(profile.type.label)],
      ...TENDENCY_CODES.map((c) => [
        `Skor ${TENDENCY_LABEL[c]} (0-100)`,
        numberCell(profile.tendencies[c].score),
      ]),
      [
        'Kriteria produk dominan',
        textCell(PRODUCT_CRITERIA_LABEL[profile.kriteriaDominan] ?? profile.kriteriaDominan),
      ],
      [],
      ['Catatan', NOTE_DRAFT],
    ],
    { boldRows: [0, 3, 14] },
  );

  const shop = newSheet(workbook, 'Belanja', [14, 40, 20, 26, 8, 18, 18, 14]);
  if (!order) {
    addRows(shop, [['Belanja'], ['Responden ini belum checkout.']], { boldRows: [0] });
    return workbook;
  }
  addRows(
    shop,
    [
      ['Belanja (Rupiah)'],
      ['Saldo awal', numberCell(num(order.saldoAwal))],
      ['Total barang', numberCell(num(order.totalBelanja) - num(order.totalOngkir))],
      ['Total ongkir', numberCell(num(order.totalOngkir))],
      ['Total bayar', numberCell(num(order.totalBelanja))],
      ['Sisa saldo', numberCell(num(order.sisaSaldo))],
      ['Jumlah item', numberCell(order.jumlahItem)],
      ['Kategori dominan', textCell(order.kategoriDominan)],
      [],
      [
        'Kode',
        'Nama produk',
        'Kategori',
        'Kriteria',
        'Qty',
        'Harga satuan (Rp)',
        'Subtotal (Rp)',
        'Ongkir (Rp)',
      ],
      ...order.items.map((i) => [
        textCell(i.kode),
        textCell(i.nama),
        textCell(i.kategori),
        textCell(PRODUCT_CRITERIA_LABEL[i.kriteria] ?? i.kriteria),
        numberCell(i.qty),
        numberCell(num(i.hargaFinal)),
        numberCell(num(i.subtotal)),
        numberCell(num(i.ongkir)),
      ]),
    ],
    { boldRows: [0, 9] },
  );
  return workbook;
}
