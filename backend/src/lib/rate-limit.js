import { RateLimiterMemory } from 'rate-limiter-flexible';

/** Konfigurasi sama dengan aplikasi lama (src/lib/rate-limit.ts). */
const LIMITS = {
  adminLogin: { points: 5, duration: 60 },
  respondentRegistration: { points: 10, duration: 60 },
  respondentResume: { points: 5, duration: 60 },
  adminUpload: { points: 120, duration: 60 },
  respondentEvents: { points: 60, duration: 60 },
  respondentEventsIp: { points: 200, duration: 60 },
  adminExport: { points: 5, duration: 60 },
};

function build() {
  return Object.fromEntries(
    Object.entries(LIMITS).map(([name, opts]) => [name, new RateLimiterMemory(opts)]),
  );
}

let limiters = build();

export function getLimiter(name) {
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
