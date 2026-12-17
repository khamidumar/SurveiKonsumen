import { RateLimiterMemory } from 'rate-limiter-flexible';

import { getEnv } from '../config/env.js';

/**
 * Batas per menit. Responden dibatasi berlapis (PRD v1.8 §13): ketat per perangkat (cookie
 * `sv_device`) atau per sesi, plus plafon longgar per IP dari env karena di jaringan kantor
 * ratusan orang berbagi satu IP publik.
 */
function limits() {
  const env = getEnv();
  return {
    adminLogin: { points: 5, duration: 60 },
    // Lupa password: per IP dan per email, 3 per 15 menit (mencegah membanjiri kotak masuk).
    adminForgot: { points: 3, duration: 15 * 60 },
    adminReset: { points: 10, duration: 15 * 60 },
    respondentRegistration: { points: 10, duration: 60 },
    respondentRegistrationIp: { points: env.RATE_LIMIT_REGISTER_PER_IP, duration: 60 },
    adminUpload: { points: 120, duration: 60 },
    respondentEvents: { points: 60, duration: 60 },
    respondentEventsIp: { points: env.RATE_LIMIT_EVENTS_PER_IP, duration: 60 },
    // Tulis per sesi responden (autosave, submit, keranjang, checkout). 60 soal + isian "lain"
    // ber-jeda 600 ms jauh di bawah 300/menit; yang kena hanya skrip yang membanjiri.
    respondentWrite: { points: 300, duration: 60 },
    adminExport: { points: 5, duration: 60 },
    // Endpoint hapus data yang memverifikasi password admin: membatasi tebakan dari sesi curian.
    adminConfirmPassword: { points: 10, duration: 15 * 60 },
  };
}

function build() {
  return Object.fromEntries(
    Object.entries(limits()).map(([name, opts]) => [name, new RateLimiterMemory(opts)]),
  );
}

let limiters = null;

export function getLimiter(name) {
  limiters ??= build();
  const limiter = limiters[name];
  if (!limiter) throw new Error(`Limiter tidak dikenal: ${name}`);
  return limiter;
}

/** true bila masih boleh, false bila kuota habis. */
export async function consume(name, key) {
  try {
    await getLimiter(name).consume(key);
    return true;
  } catch (error) {
    if (error instanceof Error) throw error;
    return false;
  }
}

/** Hanya untuk tes: kosongkan semua hitungan. */
export function resetRateLimiters() {
  limiters = build();
}
