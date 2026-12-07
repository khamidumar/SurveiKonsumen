import { getEnv } from '../config/env.js';
import { sendError } from '../lib/api-error.js';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function isAllowedOrigin(req) {
  const origin = req.get('origin');
  return Boolean(origin) && origin === getEnv().APP_ORIGIN;
}

/** CSRF: request mutasi wajib ber-Origin sama dengan APP_URL. */
export function requireSameOrigin(message = 'Verifikasi Origin gagal.') {
  return (req, res, next) => {
    if (!MUTATING.has(req.method) || isAllowedOrigin(req)) return next();
    return sendError(res, 403, 'CSRF_BLOCKED', message);
  };
}
