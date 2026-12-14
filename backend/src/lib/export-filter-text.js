/**
 * Teks filter menu "Data & Ekspor": rincian lengkap untuk isi rangkuman, dan label pendek untuk
 * nama file (tanpa `<`, `≥`, atau kalimat panjang). Urutan filter sama di keduanya.
 */
import { GENDER_LABEL, INCOME_RANGE_LABEL, PAYLATER_LABEL } from '@survei/shared/constants.js';
import { AGE_BANDS, TENDENCY_LABEL } from '@survei/shared/profile/config.js';

const STATUS_TEXT = {
  REGISTERED: 'Terdaftar',
  SURVEYING: 'Mengisi survei',
  SHOPPING: 'Berbelanja',
  COMPLETED: 'Selesai',
};
const INCOME_SHORT = {
  LT_1JT: 'di bawah 1 jt',
  '1_3JT': '1-2,9 jt',
  '3_5JT': '3-4,9 jt',
  '5_7JT': '5-6,9 jt',
  '7_10JT': '7-9,9 jt',
  GTE_10JT: '10 jt ke atas',
};
const PAYLATER_SHORT = {
  AKTIF_SERING: 'PayLater aktif',
  SESEKALI: 'PayLater sesekali',
  PERNAH_BERHENTI: 'PayLater berhenti',
  BELUM_TERTARIK: 'PayLater belum, tertarik',
  BELUM_TIDAK_TERTARIK: 'PayLater belum, tidak tertarik',
  TIDAK_TAHU: 'PayLater tidak tahu',
};
const AGE_SHORT = { LT_20: 'di bawah 20', GTE_40: '40 ke atas' };
const MAX_PARTS = 3;

const ageLabel = (key) => AGE_BANDS.find((b) => b.key === key)?.label ?? key;
/** `YYYY-MM-DD` → `DD-MM-YYYY`. */
const dmy = (date) => date.split('-').reverse().join('-');
const dm = (date) => dmy(date).slice(0, 5);

function dateRange({ dateFrom, dateTo }, format, between) {
  if (dateFrom && dateTo) return `${format(dateFrom)} ${between} ${format(dateTo)}`;
  if (dateFrom) return `sejak ${format(dateFrom)}`;
  return dateTo ? `sd ${format(dateTo)}` : null;
}

function shortParts(f) {
  const range = dateRange(f, dm, 'sd');
  return [
    f.status && STATUS_TEXT[f.status],
    range && `Daftar ${range}`,
    f.gender && GENDER_LABEL[f.gender],
    f.usia && `Usia ${AGE_SHORT[f.usia] ?? ageLabel(f.usia)}`,
    f.pendapatan && `Pendapatan ${INCOME_SHORT[f.pendapatan]}`,
    f.paylater && PAYLATER_SHORT[f.paylater],
    f.kecenderungan && TENDENCY_LABEL[f.kecenderungan],
    f.excludeFlagged && 'Tanpa data bermasalah',
  ].filter(Boolean);
}

/** Paling banyak tiga filter; sisanya `+N filter`. */
export function shortFilterLabel(filters) {
  const parts = shortParts(filters);
  if (parts.length === 0) return 'Semua Responden';
  const rest = parts.length - MAX_PARTS;
  const shown = parts.slice(0, MAX_PARTS).join(', ');
  return rest > 0 ? `${shown}, +${rest} filter` : shown;
}

export function describeDataFilters(f) {
  const range = dateRange(f, dmy, 'sampai');
  const parts = [
    f.status && `Status: ${STATUS_TEXT[f.status]}`,
    range && `Tanggal daftar: ${range}`,
    f.gender && `Jenis kelamin: ${GENDER_LABEL[f.gender]}`,
    f.usia && `Usia: ${ageLabel(f.usia)}`,
    f.pendapatan && `Pendapatan: ${INCOME_RANGE_LABEL[f.pendapatan]}`,
    f.paylater && `PayLater: ${PAYLATER_LABEL[f.paylater]}`,
    f.kecenderungan && `Kecenderungan tertinggi: ${TENDENCY_LABEL[f.kecenderungan]}`,
    f.excludeFlagged && 'Data bermasalah dibuang',
  ].filter(Boolean);
  return parts.length ? parts.join('; ') : 'Semua responden';
}
