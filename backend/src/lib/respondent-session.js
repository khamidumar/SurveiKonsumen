import crypto from 'node:crypto';

import { getEnv } from '../config/env.js';

export const RESPONDENT_COOKIE_NAME = 'rid';
/** Sesi berakhir setelah diam selama ini; setiap request yang sah menghitung ulang dari nol. */
export const RESPONDENT_SESSION_MAX_AGE_SECONDS = 12 * 60 * 60;

const RESUME_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // tanpa 0, O, 1, I

/** Token sesi 32 byte CSPRNG (hex). Yang disimpan di DB hanya hash SHA-256-nya. */
export function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashSessionToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/** Pengisi kolom `resume_code` (NOT NULL UNIQUE). Fitur kode lanjut dihapus di PRD v1.32. */
export function generateResumeCode() {
  let raw = '';
  for (let i = 0; i < 8; i += 1) {
    raw += RESUME_ALPHABET[crypto.randomInt(0, RESUME_ALPHABET.length)];
  }
  return raw;
}

/** Hash IP/User-Agent dengan HASH_SALT untuk deteksi duplikat tanpa menyimpan data mentah. */
export function hashWithSalt(value) {
  const salt = getEnv().HASH_SALT;
  if (!salt) throw new Error('HASH_SALT belum dikonfigurasi.');
  return crypto.createHash('sha256').update(`${salt}:${value}`).digest('hex');
}

export function respondentCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: getEnv().isProduction,
    path: '/',
    maxAge: RESPONDENT_SESSION_MAX_AGE_SECONDS * 1000,
  };
}
