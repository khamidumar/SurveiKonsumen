import { sendError } from '../lib/api-error.js';
import { clientIp } from '../lib/client-ip.js';
import { consume } from '../lib/rate-limit.js';

/**
 * Middleware rate limit. `keyFn(req)` menentukan kunci (default: IP klien).
 * Respons 429 RATE_LIMITED dengan pesan per endpoint.
 */
export function rateLimit(name, { keyFn, message } = {}) {
  return async (req, res, next) => {
    const key = keyFn ? keyFn(req) : `ip:${clientIp(req)}`;
    if (await consume(name, key)) return next();
    return sendError(
      res,
      429,
      'RATE_LIMITED',
      message ?? 'Terlalu banyak permintaan. Coba lagi sebentar lagi.',
    );
  };
}

export const RESPONDENT_WRITE_MESSAGE =
  'Terlalu banyak perubahan dalam satu menit. Tunggu sebentar, lalu coba lagi.';

/** Dipasang setelah `requireRespondent`: kunci = sesi responden, bukan IP (aman untuk NAT kantor). */
export const respondentWriteLimit = rateLimit('respondentWrite', {
  keyFn: (req) => `rid:${req.respondent.id}`,
  message: RESPONDENT_WRITE_MESSAGE,
});
