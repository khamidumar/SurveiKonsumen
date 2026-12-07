import { sendError } from '../lib/api-error.js';
import { ADMIN_SESSION_COOKIE } from '../lib/auth.js';
import { getAdminSession } from '../services/admin-auth.service.js';

const UNAUTHORIZED = 'Sesi admin tidak valid atau sudah kadaluarsa.';

/** 401 tanpa sesi admin valid; bila valid `req.admin = { userId, email }`. */
export async function requireAdmin(req, res, next) {
  const session = await getAdminSession(req.cookies?.[ADMIN_SESSION_COOKIE]);
  if (!session) return sendError(res, 401, 'UNAUTHORIZED', UNAUTHORIZED);
  req.admin = session;
  return next();
}
