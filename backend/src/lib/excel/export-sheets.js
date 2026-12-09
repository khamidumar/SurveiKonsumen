import {
  CHOICE_LETTERS,
  GENDER_LABEL,
  INCOME_RANGE_LABEL,
  PAYLATER_LABEL,
  QUESTION_TYPE_LABEL,
} from '@survei/shared/constants.js';
import { formatRespondentId } from '@survei/shared/format.js';
import { formatWibDateTime, minutesBetween } from '@survei/shared/time.js';

import { jsonCell, numberCell, textCell } from './sanitize.js';

/** Header tetap per sheet (PRD §11). `Jawaban_Survei` dibentuk dari kode soal. */
export const SHEET_HEADERS = {
  Data_Responden: [
    'ID_Responden',
    'Nama',
    'Tanggal_Lahir',
    'Usia',
    'Jenis_Kelamin',
    'Pendapatan_Per_Bulan',
    'PayLater',
    'Status',
    'Waktu_Mulai',
    'Waktu_Selesai_Survei',
    'Waktu_Selesai',
    'Durasi_Menit',
    'Durasi_Survei_Menit',
    'Durasi_Belanja_Menit',
    'Lulus_Attention_Check',
    'Flag_Duplikat',
  ],
  Transaksi_Belanja: [
    'ID_Responden',
    'Saldo_Awal',
    'Total_Belanja',
    'Total_Ongkir',
    'Sisa_Saldo',
    'Jumlah_Item_Dibeli',
    'Daftar_Produk_Dibeli',
    'Kategori_Dominan_Terbeli',
    'Kriteria_Dominan_Terbeli',
    'Jumlah_Notif_Saldo_Kurang',
  ],
  Detail_Item_Belanja: [
    'ID_Responden',
    'Kode_Produk',
    'Grup_Produk',
    'Nama_Produk',
    'Kategori',
    'Kriteria',
    'Harga_Normal',
    'Harga_Final',
    'Qty',
    'Subtotal',
    'Ongkir',
    'Urutan_Ditambah_Ke_Keranjang',
  ],
  Log_Perilaku: ['ID_Responden', 'Waktu', 'Tipe_Event', 'Kode_Produk', 'Qty', 'Durasi_Ms', 'Meta'],
  Katalog_Ditampilkan: [
    'ID_Responden',
    'Posisi',
    'Kode_Produk',
    'Grup_Produk',
    'Kriteria',
    'Harga_Normal',
    'Harga_Diskon',
    'Ongkir',
    'Dilihat_Detail',
    'Dibeli',
  ],
  Kamus_Soal: [
    'Kode',
    'Versi',
    'Jenis',
    'Bagian',
    'Teks',
    'Label_1',
    'Label_2',
    'Label_3',
    'Label_4',
    'Label_5',
    'Label_6',
    'Reverse_Coded',
    'Attention_Check',
    'Nilai_Diharapkan',
    'Aktif',
    ...CHOICE_LETTERS.map((l) => `Opsi_${l}`),
    'Opsi_Lain',
    'Gambar',
    'Gambar_Alt',
  ],
  Kamus_Produk: [
    'Kode_Produk',
    'Grup',
    'Nama',
    'Kategori',
    'Kriteria',
    'Harga_Normal',
    'Harga_Diskon',
    'Rating',
    'Jumlah_Terjual',
    'Ongkir',
    'Aktif',
  ],
};

/** `columns` = `[{ code, hasOther }]`; soal dengan opsi "lain" mendapat kolom `_Lain`. */
export const answerHeaders = (columns) => [
  'ID_Responden',
  ...columns.flatMap((c) =>
    c.hasOther ? [`Soal_${c.code}`, `Soal_${c.code}_Lain`] : [`Soal_${c.code}`],
  ),
];

/** Huruf opsi (A–F) untuk pilihan ganda; angka mentah 1–6 untuk Likert (tidak dibalik). */
function answerCell(answer) {
  if (!answer) return null;
  if (answer.type === 'CHOICE') return textCell(CHOICE_LETTERS[answer.value - 1] ?? null);
  return numberCell(answer.value);
}

export function yesNo(value) {
  if (value === null || value === undefined) return null;
  return value ? 'Ya' : 'Tidak';
}

const timeCell = (value) => (value ? formatWibDateTime(value) : null);
const intOrNull = (value) => (Number.isInteger(value) ? value : null);
// Snapshot sebelum v1.14 tidak punya ongkir dan memang tanpa ongkir: tulis 0.
const snapshotOngkir = (s) =>
  s.ongkir === undefined || s.ongkir === null ? 0 : intOrNull(s.ongkir);

export function dataRespondenRow(r) {
  return [
    formatRespondentId(r.seq),
    textCell(r.nama),
    textCell(r.tanggalLahir),
    numberCell(r.usia),
    textCell(GENDER_LABEL[r.gender] ?? null),
    textCell(INCOME_RANGE_LABEL[r.pendapatan] ?? null),
    textCell(PAYLATER_LABEL[r.paylater] ?? null),
    r.status,
    timeCell(r.startedAt),
    timeCell(r.surveyDoneAt),
    timeCell(r.finishedAt),
    minutesBetween(r.startedAt, r.finishedAt),
    minutesBetween(r.surveyStartedAt, r.surveyDoneAt),
    minutesBetween(r.shoppingStartAt, r.finishedAt),
    yesNo(r.attentionPassed),
    yesNo(r.dupFlag),
  ];
}

/**
 * Satu baris `Jawaban_Survei`: Likert = angka 1–6, pilihan = huruf, kolom `_Lain` = isian
 * teks (aman formula injection). Kosong bila tidak dijawab.
 */
export function jawabanRow(idResponden, columns, answers = []) {
  const byCode = new Map(answers.map((a) => [a.code, a]));
  const cells = columns.flatMap((c) => {
    const answer = byCode.get(c.code);
    const main = answerCell(answer);
    return c.hasOther ? [main, textCell(answer?.otherText ?? null)] : [main];
  });
  return [idResponden, ...cells];
}

export function transaksiRow(idResponden, order, insufficientCount) {
  if (!order) {
    return [idResponden, null, null, null, null, null, null, null, null, insufficientCount];
  }
  return [
    idResponden,
    numberCell(order.saldoAwal),
    numberCell(order.totalBelanja),
    numberCell(order.totalOngkir),
    numberCell(order.sisaSaldo),
    numberCell(order.jumlahItem),
    textCell(order.items.map((i) => `${i.nama} x ${i.qty}`).join('; ')),
    textCell(order.kategoriDominan),
    textCell(order.kriteriaDominan),
    numberCell(insufficientCount),
  ];
}

export function detailItemRows(idResponden, order) {
  if (!order) return [];
  return order.items.map((i) => [
    idResponden,
    textCell(i.kode),
    textCell(i.grup),
    textCell(i.nama),
    textCell(i.kategori),
    textCell(i.kriteria),
    numberCell(i.hargaNormal),
    numberCell(i.hargaFinal),
    numberCell(i.qty),
    numberCell(i.subtotal),
    numberCell(i.ongkir),
    numberCell(i.addSeq),
  ]);
}

/** Nilai dari snapshot beku katalog, bukan dari produk saat ini. */
export function katalogRows(idResponden, displays = [], viewed = [], order = null) {
  const viewedIds = new Set(viewed.map((v) => v.productId));
  const boughtIds = new Set((order?.items ?? []).map((i) => i.productId));
  return displays.map((d) => {
    const s = d.snapshot ?? {};
    return [
      idResponden,
      numberCell(d.position),
      textCell(s.kode ?? ''),
      textCell(s.grup ?? ''),
      textCell(s.kriteria ?? ''),
      intOrNull(s.hargaNormal),
      intOrNull(s.hargaDiskon),
      snapshotOngkir(s),
      yesNo(viewedIds.has(d.productId)),
      yesNo(boughtIds.has(d.productId)),
    ];
  });
}

export function logRow(event) {
  return [
    formatRespondentId(event.seq),
    timeCell(event.serverTs),
    textCell(event.type),
    textCell(event.kodeProduk),
    numberCell(event.qty),
    numberCell(event.durationMs),
    jsonCell(event.meta),
  ];
}

export function kamusSoalRow(q) {
  const labels = q.labels && typeof q.labels === 'object' ? q.labels : {};
  const options = Array.isArray(q.options) ? q.options : [];
  return [
    textCell(q.code),
    numberCell(q.version),
    textCell(QUESTION_TYPE_LABEL[q.type] ?? q.type ?? null),
    textCell(q.section ?? null),
    textCell(q.text),
    ...[1, 2, 3, 4, 5, 6].map((n) => textCell(labels[String(n)] ?? null)),
    yesNo(q.isReverseCoded),
    yesNo(q.isAttentionCheck),
    numberCell(q.expectedValue),
    yesNo(q.isActive),
    ...CHOICE_LETTERS.map((_, i) => textCell(options[i] ?? null)),
    textCell(q.otherOption ? CHOICE_LETTERS[q.otherOption - 1] : null),
    textCell(q.imageUrl ?? null),
    textCell(q.imageAlt ?? null),
  ];
}

export function kamusProdukRow(p) {
  return [
    textCell(p.kode),
    textCell(p.grup),
    textCell(p.nama),
    textCell(p.kategori),
    textCell(p.kriteria),
    numberCell(p.hargaNormal),
    numberCell(p.hargaDiskon),
    numberCell(p.rating === null ? null : Number(p.rating)),
    numberCell(p.jumlahTerjual),
    numberCell(p.ongkir),
    yesNo(p.isActive),
  ];
}
