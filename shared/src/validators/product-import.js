import { z } from 'zod';

import { GENDER_TAG_VALUES, PRODUCT_CRITERIA_VALUES } from '../constants.js';

export const PRODUCT_IMPORT_HEADERS = [
  'kode_produk',
  'grup',
  'nama',
  'kategori',
  'tag_gender',
  'harga_normal',
  'harga_diskon',
  'rating',
  'jumlah_terjual',
  'tipe_kriteria',
  'foto_url',
  'deskripsi',
  'aktif',
];

export const PRODUCT_IMPORT_REQUIRED_HEADERS = [
  'kode_produk',
  'grup',
  'nama',
  'kategori',
  'tag_gender',
  'harga_normal',
  'rating',
  'jumlah_terjual',
  'tipe_kriteria',
];

function parseBool(v, defaultValue) {
  const s = v.trim().toLowerCase();
  if (!s) return defaultValue;
  if (['ya', 'yes', 'true', '1', 'aktif'].includes(s)) return true;
  if (['tidak', 'no', 'false', '0', 'nonaktif'].includes(s)) return false;
  return null;
}

function parseIntStrict(v) {
  const s = v.trim();
  if (!s) return null;
  if (!/^-?\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isInteger(n) ? n : null;
}

function parseRating(v) {
  const s = v.trim().replace(',', '.');
  if (!s) return null;
  if (!/^\d+(\.\d{1})?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const kodeSchema = z
  .string()
  .trim()
  .min(1)
  .max(30)
  .regex(/^[A-Za-z0-9_-]+$/);
const fotoUrlSchema = z.string().trim().url().startsWith('https://').max(500);

export function normalizeGenderTag(v) {
  const s = v.trim().toUpperCase();
  if (s === 'PRIA' || s === 'LAKI-LAKI' || s === 'LAKI_LAKI' || s === 'L') return 'PRIA';
  if (s === 'WANITA' || s === 'PEREMPUAN' || s === 'P') return 'WANITA';
  if (s === 'UNISEX' || s === 'U') return 'UNISEX';
  return null;
}

export function normalizeKriteria(v) {
  const s = v.trim().toUpperCase();
  return PRODUCT_CRITERIA_VALUES.includes(s) ? s : null;
}

/** Validasi satu baris impor produk. Hasil: `{ ok: true, data }` atau `{ ok: false, messages }`. */
export function validateProductImportRow(row) {
  const messages = [];
  const kodeRaw = (row.kode_produk ?? '').trim();
  if (!kodeSchema.safeParse(kodeRaw).success)
    messages.push('kode_produk wajib (huruf/angka/_/-, maks 30).');

  const grup = (row.grup ?? '').trim();
  if (!grup) messages.push('grup wajib diisi.');
  else if (grup.length > 60) messages.push('grup maksimal 60 karakter.');

  const nama = (row.nama ?? '').trim();
  if (!nama) messages.push('nama wajib diisi.');
  else if (nama.length > 150) messages.push('nama maksimal 150 karakter.');

  const kategori = (row.kategori ?? '').trim();
  if (!kategori) messages.push('kategori wajib diisi.');
  else if (kategori.length > 60) messages.push('kategori maksimal 60 karakter.');

  const genderTag = normalizeGenderTag(row.tag_gender ?? '');
  if (!genderTag) messages.push('tag_gender harus PRIA/WANITA/UNISEX.');

  const hargaNormal = parseIntStrict(row.harga_normal ?? '');
  if (hargaNormal === null || hargaNormal <= 0)
    messages.push('harga_normal harus bilangan bulat > 0.');

  const hargaDiskonRaw = (row.harga_diskon ?? '').trim();
  let hargaDiskon = null;
  if (hargaDiskonRaw) {
    const d = parseIntStrict(hargaDiskonRaw);
    if (d === null || d <= 0) messages.push('harga_diskon harus bilangan bulat > 0.');
    else hargaDiskon = d;
  }
  if (hargaNormal !== null && hargaDiskon !== null && hargaDiskon >= hargaNormal) {
    messages.push('harga_diskon harus lebih kecil dari harga_normal.');
  }

  const rating = parseRating(row.rating ?? '');
  if (rating === null || rating < 0 || rating > 5)
    messages.push('rating harus 0-5 (maks 1 desimal).');

  const jumlahTerjual = parseIntStrict(row.jumlah_terjual ?? '');
  if (jumlahTerjual === null || jumlahTerjual < 0)
    messages.push('jumlah_terjual harus bilangan bulat >= 0.');

  const kriteria = normalizeKriteria(row.tipe_kriteria ?? '');
  if (!kriteria) messages.push('tipe_kriteria tidak valid.');

  const fotoUrlRaw = (row.foto_url ?? '').trim();
  let fotoUrl = null;
  if (fotoUrlRaw) {
    if (!fotoUrlSchema.safeParse(fotoUrlRaw).success)
      messages.push('foto_url harus URL https yang valid.');
    else fotoUrl = fotoUrlRaw;
  }

  const deskripsiRaw = (row.deskripsi ?? '').trim();
  if (deskripsiRaw.length > 1000) messages.push('deskripsi maksimal 1000 karakter.');
  const deskripsi = deskripsiRaw ? deskripsiRaw : null;

  const aktif = parseBool(row.aktif ?? '', true);
  if (aktif === null) messages.push('aktif harus ya/tidak.');

  if (
    messages.length > 0 ||
    !genderTag ||
    hargaNormal === null ||
    rating === null ||
    jumlahTerjual === null ||
    !kriteria ||
    aktif === null
  ) {
    return { ok: false, messages };
  }

  return {
    ok: true,
    data: {
      kode: kodeRaw,
      grup,
      nama,
      kategori,
      genderTag,
      hargaNormal,
      hargaDiskon,
      rating,
      jumlahTerjual,
      kriteria,
      fotoUrl,
      deskripsi,
      isActive: aktif,
    },
  };
}

export { GENDER_TAG_VALUES };
