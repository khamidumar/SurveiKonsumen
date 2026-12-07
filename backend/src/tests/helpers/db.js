import crypto from 'node:crypto';

import { getPool } from '../../db/pool.js';

export function db() {
  return getPool();
}

export async function q(text, values = []) {
  return getPool().query(text, values);
}

function randomHex(bytes) {
  return crypto.randomBytes(bytes).toString('hex');
}

const RESUME_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export function randomResumeCode() {
  let s = '';
  for (let i = 0; i < 8; i += 1) s += RESUME_ALPHABET[crypto.randomInt(0, RESUME_ALPHABET.length)];
  return s;
}

/** Fixture: sisipkan responden langsung ke DB. Kolom tambahan via `extra`. */
export async function insertRespondent(extra = {}) {
  const base = {
    token_hash: randomHex(32),
    resume_code: randomResumeCode(),
    nama: 'Responden Uji',
    tanggal_lahir: '2000-01-01',
    usia: 26,
    gender: 'LAKI_LAKI',
    status: 'SURVEYING',
    seed: 12345,
    ...extra,
  };
  const keys = Object.keys(base);
  const values = keys.map((k) => {
    const v = base[k];
    return v !== null && typeof v === 'object' && !(v instanceof Date) ? JSON.stringify(v) : v;
  });
  const placeholders = keys.map((_, i) => `$${i + 1}`).join(', ');
  const { rows } = await getPool().query(
    `INSERT INTO respondents (${keys.join(', ')}) VALUES (${placeholders}) RETURNING id, seq`,
    values,
  );
  return rows[0];
}

/** Hapus semua data responden (cascade) — dipakai di beforeEach tes integrasi. */
export async function clearRespondents() {
  await getPool().query('DELETE FROM respondents');
}
