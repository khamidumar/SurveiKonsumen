import { clearCookie } from '../../lib/cookies.js';
import { PREVIEW_COOKIE_NAME, previewCookieOptions } from '../../lib/preview.js';
import { RESPONDENT_COOKIE_NAME } from '../../lib/respondent-session.js';
import * as preview from '../../services/preview.service.js';

/** Mulai pratinjau: set cookie pratinjau dan buang sesi responden lama di browser ini. */
export async function start(req, res) {
  res.cookie(PREVIEW_COOKIE_NAME, '1', previewCookieOptions());
  clearCookie(res, RESPONDENT_COOKIE_NAME);
  await preview.auditPreviewStart(req.admin);
  res.json({ ok: true, startPath: '/mulai' });
}

export async function list(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await preview.listPreviewRespondents());
}

export async function purge(req, res) {
  res.json(await preview.purgePreview(req.admin));
}
