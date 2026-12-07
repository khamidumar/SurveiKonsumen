import { GENDER_VALUES } from '@survei/shared/constants.js';
import { z } from 'zod';

export const DRAFT_KEY = 'survei.registrationDraft.v1';

// Draft hanya berisi nama, tanggal lahir, gender (tanpa token). Nilai rusak diabaikan per field.
const draftSchema = z.object({
  nama: z.string().max(200).catch(''),
  tanggalLahir: z.string().max(10).catch(''),
  gender: z.enum(GENDER_VALUES).or(z.literal('')).catch(''),
});

export const EMPTY_DRAFT = { nama: '', tanggalLahir: '', gender: '' };

export function readDraft(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object') return null;
    return draftSchema.parse({ ...EMPTY_DRAFT, ...parsed });
  } catch {
    return null;
  }
}

export function writeDraft(values, storage = globalThis.localStorage) {
  try {
    storage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        nama: values.nama,
        tanggalLahir: values.tanggalLahir,
        gender: values.gender,
      }),
    );
  } catch {
    // storage penuh/terkunci: abaikan
  }
}

export function clearDraft(storage = globalThis.localStorage) {
  try {
    storage.removeItem(DRAFT_KEY);
  } catch {
    // abaikan
  }
}

/** Validasi klien (sama dengan form lama); server tetap memvalidasi ulang dengan Zod. */
export function validateRegistration(values, now = new Date()) {
  const errors = {};
  const nama = values.nama.trim();
  if (!nama) errors.nama = 'Nama wajib diisi.';
  else if (nama.length < 2) errors.nama = 'Nama minimal 2 karakter.';
  else if (nama.length > 100) errors.nama = 'Nama maksimal 100 karakter.';

  if (!values.tanggalLahir) {
    errors.tanggalLahir = 'Tanggal lahir wajib diisi.';
  } else {
    const birth = new Date(`${values.tanggalLahir}T00:00:00Z`);
    if (Number.isNaN(birth.getTime())) errors.tanggalLahir = 'Tanggal lahir tidak valid.';
    else if (birth > now) errors.tanggalLahir = 'Tanggal lahir tidak boleh di masa depan.';
  }

  if (!values.gender) errors.gender = 'Pilih jenis kelamin.';
  return errors;
}

export function isRegistrationComplete(values) {
  return values.nama.trim().length >= 2 && Boolean(values.tanggalLahir) && Boolean(values.gender);
}
