import { ADMIN_SESSION_COOKIE } from '../lib/auth.js';
import { PREVIEW_COOKIE_NAME } from '../lib/preview.js';
import { getAdminSession } from '../services/admin-auth.service.js';

/**
 * FR-A-51: `req.preview = true` hanya bila cookie `preview_mode` ada DAN sesi admin valid.
 * Tanpa cookie pratinjau tidak ada pemeriksaan sesi (jalur responden biasa tetap ringan).
 */
export async function attachPreview(req, res, next) {
  req.preview = false;
  if (req.cookies?.[PREVIEW_COOKIE_NAME] !== '1') return next();
  const session = await getAdminSession(req.cookies?.[ADMIN_SESSION_COOKIE]);
  req.preview = Boolean(session);
  return next();
}
