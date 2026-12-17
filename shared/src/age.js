import { MAX_AGE, MIN_AGE, SERVER_TIMEZONE } from './constants.js';

const jakartaDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: SERVER_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Ambil komponen tanggal (Y/M/D) menurut zona waktu Asia/Jakarta. */
export function getDatePartsInJakarta(date) {
  const parts = jakartaDateFormatter.formatToParts(date);
  const get = (type) => Number(parts.find((part) => part.type === type)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

/**
 * Hitung usia dalam tahun penuh berdasarkan tanggal server (Asia/Jakarta).
 * Ulang tahun hari ini sudah dihitung bertambah; ulang tahun besok belum.
 */
export function calculateAge(tanggalLahir, now = new Date()) {
  if (Number.isNaN(tanggalLahir.getTime()) || Number.isNaN(now.getTime())) {
    throw new RangeError('Tanggal tidak valid.');
  }
  const birth = getDatePartsInJakarta(tanggalLahir);
  const today = getDatePartsInJakarta(now);
  let age = today.year - birth.year;
  const hasHadBirthday =
    today.month > birth.month || (today.month === birth.month && today.day >= birth.day);
  if (!hasHadBirthday) age -= 1;
  return age;
}

/** Usia dalam rentang MIN_AGE–MAX_AGE. */
export function isAllowedAge(age) {
  return Number.isInteger(age) && age >= MIN_AGE && age <= MAX_AGE;
}

/** `YYYY-MM-DD` yang benar-benar ada di kalender (`Date` menggeser 31 Februari ke Maret). */
export function isCalendarDate(value) {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
