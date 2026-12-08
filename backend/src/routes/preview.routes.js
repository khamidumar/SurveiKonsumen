import { Router } from 'express';

import { clearCookie } from '../lib/cookies.js';
import { PREVIEW_COOKIE_NAME } from '../lib/preview.js';
import { RESPONDENT_COOKIE_NAME } from '../lib/respondent-session.js';
import { requireSameOrigin } from '../middleware/origin-check.js';

/**
 * POST /api/preview/stop sengaja di luar /api/admin: "Keluar pratinjau" tetap jalan walau sesi
 * admin sudah habis. Endpoint ini hanya menghapus cookie milik browser itu sendiri.
 */
export const previewRouter = Router();
previewRouter.post('/preview/stop', requireSameOrigin(), (req, res) => {
  clearCookie(res, PREVIEW_COOKIE_NAME);
  clearCookie(res, RESPONDENT_COOKIE_NAME);
  res.json({ ok: true });
});
