import { formatRespondentId } from '@survei/shared/format.js';
import { formatWibDateTime, minutesBetween } from '@survei/shared/time.js';

import { jsonCell, numberCell, textCell } from './sanitize.js';

/** Header tetap per sheet (PRD §11). `Jawaban_Likert` dibentuk dari kode soal. */
export const SHEET_HEADERS = {
  Data_Responden: [
    'ID_Responden',
    'Nama',
    'Tanggal_Lahir',
    'Usia',
    'Gender',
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
    'Tag_Gender',
    'Kriteria',
    'Harga_Normal',
    'Harga_Final',
    'Qty',
    'Subtotal',
    'Urutan_Ditambah_Ke_Keranjang',
    'Produk_Dominan_Untuk_Responden',
  ],
  Log_Perilaku: ['ID_Responden', 'Waktu', 'Tipe_Event', 'Kode_Produk', 'Qty', 'Durasi_Ms', 'Meta'],
  Katalog_Ditampilkan: [
    'ID_Responden',
    'Posisi',
    'Kode_Produk',
    'Grup_Produk',
    'Tag_Gender',
    'Kriteria',
    'Dominan',
    'Harga_Normal',
    'Harga_Diskon',
    'Dilihat_Detail',
    'Dibeli',
  ],
  Kamus_Soal: [
    'Kode',
    'Versi',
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
  ],
  Kamus_Produk: [
    'Kode_Produk',
    'Grup',
    'Nama',
    'Kategori',
    'Tag_Gender',
    'Kriteria',
    'Harga_Normal',
    'Harga_Diskon',
    'Rating',
    'Jumlah_Terjual',
    'Aktif',
  ],
};

export const answerHeaders = (codes) => ['ID_Responden', ...codes.map((c) => `Soal_${c}`)];

export function yesNo(value) {
  if (value === null || value === undefined) return null;
  return value ? 'Ya' : 'Tidak';
}

const timeCell = (value) => (value ? formatWibDateTime(value) : null);
const intOrNull = (value) => (Number.isInteger(value) ? value : null);

export function dataRespondenRow(r) {
  return [
    formatRespondentId(r.seq),
    textCell(r.nama),
    textCell(r.tanggalLahir),
    numberCell(r.usia),
    r.gender,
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

/** Nilai Likert mentah 1–6 per kode soal; kosong bila tidak dijawab (tidak pernah dibalik). */
export function jawabanRow(idResponden, codes, answers = []) {
  const byCode = new Map(answers.map((a) => [a.code, a.value]));
  return [idResponden, ...codes.map((code) => numberCell(byCode.get(code) ?? null))];
}

export function transaksiRow(idResponden, order, insufficientCount) {
  if (!order) return [idResponden, null, null, null, null, null, null, null, insufficientCount];
  return [
    idResponden,
    numberCell(order.saldoAwal),
    numberCell(order.totalBelanja),
    numberCell(order.sisaSaldo),
    numberCell(order.jumlahItem),
    textCell(order.items.map((i) => `${i.nama} x ${i.qty}`).join('; ')),
    textCell(order.kategoriDominan),
    textCell(order.kriteriaDominan),
    numberCell(insufficientCount),
  ];
}

export function detailItemRows(idResponden, order, displays = []) {
  if (!order) return [];
  const dominant = new Map(displays.map((d) => [d.productId, d.isDominant]));
  return order.items.map((i) => [
    idResponden,
    textCell(i.kode),
    textCell(i.grup),
    textCell(i.nama),
    textCell(i.kategori),
    textCell(i.genderTag),
    textCell(i.kriteria),
    numberCell(i.hargaNormal),
    numberCell(i.hargaFinal),
    numberCell(i.qty),
    numberCell(i.subtotal),
    numberCell(i.addSeq),
    yesNo(dominant.get(i.productId) ?? false),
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
      textCell(s.genderTag ?? ''),
      textCell(s.kriteria ?? ''),
      yesNo(d.isDominant),
      intOrNull(s.hargaNormal),
      intOrNull(s.hargaDiskon),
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
  return [
    textCell(q.code),
    numberCell(q.version),
    textCell(q.text),
    ...[1, 2, 3, 4, 5, 6].map((n) => textCell(labels[String(n)] ?? null)),
    yesNo(q.isReverseCoded),
    yesNo(q.isAttentionCheck),
    numberCell(q.expectedValue),
    yesNo(q.isActive),
  ];
}

export function kamusProdukRow(p) {
  return [
    textCell(p.kode),
    textCell(p.grup),
    textCell(p.nama),
    textCell(p.kategori),
    textCell(p.genderTag),
    textCell(p.kriteria),
    numberCell(p.hargaNormal),
    numberCell(p.hargaDiskon),
    numberCell(p.rating === null ? null : Number(p.rating)),
    numberCell(p.jumlahTerjual),
    yesNo(p.isActive),
  ];
}
