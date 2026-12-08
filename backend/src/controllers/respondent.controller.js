import { clientIp } from '../lib/client-ip.js';
import { RESPONDENT_COOKIE_NAME, respondentCookieOptions } from '../lib/respondent-session.js';
import * as service from '../services/respondent.service.js';

/** Pratinjau admin (R10) akan mengisi req.preview; tanpa itu selalu responden asli. */
function isPreviewRequest(req) {
  return Boolean(req.preview);
}

export async function checkOpen(req, res, next) {
  req.registrationSetting = await service.assertRegistrationOpen({
    isPreview: isPreviewRequest(req),
  });
  next();
}

export async function register(req, res) {
  const result = await service.register({
    input: req.valid.body,
    ip: clientIp(req),
    userAgent: req.get('user-agent') ?? 'unknown',
    deviceId: req.deviceId,
    isPreview: isPreviewRequest(req),
    saldoAwal: req.registrationSetting.saldoAwal,
  });
  res.cookie(RESPONDENT_COOKIE_NAME, result.sessionToken, respondentCookieOptions());
  res.status(201).json(result.body);
}

export async function resume(req, res) {
  const result = await service.resume(req.body?.code);
  res.cookie(RESPONDENT_COOKIE_NAME, result.sessionToken, respondentCookieOptions());
  res.json(result.body);
}

export async function me(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await service.getMe(req.respondent));
}
