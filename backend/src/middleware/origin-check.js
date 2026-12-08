import { getEnv } from '../config/env.js';
import { sendError } from '../lib/api-error.js';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function isAllowedOrigin(req) {
  const origin = req.get('origin');
  return Boolean(origin) && getEnv().ALLOWED_ORIGINS.includes(origin);
}

/** CSRF: request mutasi wajib ber-Origin persis APP_URL atau salah satu APP_EXTRA_ORIGINS. */
export function requireSameOrigin(message = 'Verifikasi Origin gagal.') {
  return (req, res, next) => {
    if (!MUTATING.has(req.method) || isAllowedOrigin(req)) return next();
    return sendError(res, 403, 'CSRF_BLOCKED', message);
  };
}
