import { calculateAge, isAllowedAge, isCalendarDate } from '@survei/shared/age.js';
import { GENDER_VALUES, INCOME_RANGE_VALUES, PAYLATER_VALUES } from '@survei/shared/constants.js';
import { z } from 'zod';

/**
 * v2 (PRD v1.7): pendapatan + PayLater menggantikan gender; v1.18 menambah gender kembali.
 * Kunci tetap v2: draft lama tanpa gender tetap terbaca (gender kosong, diisi ulang responden).
 */
export const DRAFT_KEY = 'survei.registrationDraft.v2';
export const REGISTRATION_FIELDS = ['nama', 'tanggalLahir', 'gender', 'pendapatan', 'paylater'];

const NAME_PATTERN = /^[A-Za-zÀ-ÖØ-öø-ÿ\s.'’-]+$/;

// Draft hanya berisi isian form (tanpa token). Nilai rusak diabaikan per field.
const draftSchema = z.object({
  nama: z.string().max(200).catch(''),
  tanggalLahir: z.string().max(10).catch(''),
  gender: z.enum(GENDER_VALUES).or(z.literal('')).catch(''),
  pendapatan: z.enum(INCOME_RANGE_VALUES).or(z.literal('')).catch(''),
  paylater: z.enum(PAYLATER_VALUES).or(z.literal('')).catch(''),
});

export const EMPTY_DRAFT = {
  nama: '',
  tanggalLahir: '',
  gender: '',
  pendapatan: '',
  paylater: '',
};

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
    const draft = Object.fromEntries(REGISTRATION_FIELDS.map((key) => [key, values[key]]));
    storage.setItem(DRAFT_KEY, JSON.stringify(draft));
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

function birthDateError(value, now) {
  if (!value) return 'Tanggal lahir wajib diisi.';
  const birth = new Date(`${value}T00:00:00Z`);
  if (!isCalendarDate(value)) return 'Tanggal lahir tidak valid.';
  if (birth > now) return 'Tanggal lahir tidak boleh di masa depan.';
  if (!isAllowedAge(calculateAge(birth, now))) return 'Usia tidak memenuhi syarat (10–100 tahun).';
  return null;
}

/**
 * Validasi klien dengan aturan & pesan yang sama dengan `registrationSchema` di shared.
 * Server tetap memvalidasi ulang. Urutan kunci hasil = urutan field di form.
 */
export function validateRegistration(values, now = new Date()) {
  const errors = {};
  const nama = values.nama.trim();
  if (!nama) errors.nama = 'Nama wajib diisi.';
  else if (nama.length < 2) errors.nama = 'Nama minimal 2 karakter.';
  else if (nama.length > 100) errors.nama = 'Nama maksimal 100 karakter.';
  else if (!NAME_PATTERN.test(nama))
    errors.nama = 'Nama hanya boleh berisi huruf, spasi, atau tanda baca umum.';

  const birth = birthDateError(values.tanggalLahir, now);
  if (birth) errors.tanggalLahir = birth;

  if (!GENDER_VALUES.includes(values.gender)) errors.gender = 'Pilih jenis kelamin.';
  if (!INCOME_RANGE_VALUES.includes(values.pendapatan))
    errors.pendapatan = 'Pilih rentang pendapatan.';
  if (!PAYLATER_VALUES.includes(values.paylater))
    errors.paylater = 'Pilih salah satu jawaban PayLater.';
  return errors;
}

/**
 * Tombol "Lanjut" aktif bila semua field terisi (FR-R-04). Sengaja lebih longgar dari
 * `validateRegistration`: aturan rinci (pola nama, batas usia) ditampilkan saat tombol ditekan,
 * bukan dengan tombol yang terkunci tanpa penjelasan.
 */
export function missingRegistrationFields(values) {
  return REGISTRATION_FIELDS.filter((key) =>
    key === 'nama' ? values.nama.trim().length < 2 : !values[key],
  );
}

export function isRegistrationComplete(values) {
  return missingRegistrationFields(values).length === 0;
}
