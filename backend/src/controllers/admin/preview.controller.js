import { clientIp } from '../../lib/client-ip.js';
import { clearCookie } from '../../lib/cookies.js';
import { PREVIEW_COOKIE_NAME, previewCookieOptions } from '../../lib/preview.js';
import { RESPONDENT_COOKIE_NAME, respondentCookieOptions } from '../../lib/respondent-session.js';
import * as preview from '../../services/preview.service.js';

/**
 * Mulai pratinjau: set cookie pratinjau; sesi responden lama di browser ini dibuang, atau
 * diganti sesi responden pratinjau baru bila mulai dari tahap Survei/Belanja.
 */
export async function start(req, res) {
  const { sessionToken, startPath } = await preview.startPreview(req.admin, {
    stage: req.valid.body.stage,
    ip: clientIp(req),
    userAgent: req.get('user-agent') ?? 'unknown',
  });
  res.cookie(PREVIEW_COOKIE_NAME, '1', previewCookieOptions());
  if (sessionToken) {
    res.cookie(RESPONDENT_COOKIE_NAME, sessionToken, respondentCookieOptions());
  } else {
    clearCookie(res, RESPONDENT_COOKIE_NAME);
  }
  res.json({ ok: true, startPath });
}

export async function list(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await preview.listPreviewRespondents());
}

export async function purge(req, res) {
  res.json(await preview.purgePreview(req.admin));
}
