import { Router } from 'express';

import { registrationSchema } from '@survei/shared/validators/respondent.js';

import * as ctrl from '../controllers/respondent.controller.js';
import { attachDevice } from '../middleware/device.js';
import { requireSameOrigin } from '../middleware/origin-check.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { rejectInvalidJson } from '../middleware/reject-invalid-json.js';
import { requireRespondent } from '../middleware/require-respondent.js';
import { validate } from '../middleware/validate.js';

const firstIssue = (error) => error.issues[0]?.message ?? 'Data registrasi tidak valid.';
const TOO_MANY_TRIES = 'Terlalu banyak percobaan. Coba lagi sebentar lagi.';
/** Kunci batas ketat: perangkat (cookie `sv_device`), bukan IP yang dipakai bersama satu kantor. */
const byDevice = (req) => `device:${req.deviceId}`;

export const respondentRouter = Router();

// Urutan sama dengan aplikasi lama: rate limit → survei dibuka → JSON → validasi.
respondentRouter.post(
  '/respondents',
  requireSameOrigin(),
  attachDevice,
  rateLimit('respondentRegistration', { keyFn: byDevice }),
  rateLimit('respondentRegistrationIp'),
  ctrl.checkOpen,
  rejectInvalidJson,
  validate({ body: registrationSchema }, firstIssue),
  ctrl.register,
);

respondentRouter.post(
  '/respondents/resume',
  requireSameOrigin(),
  attachDevice,
  rateLimit('respondentResume', { keyFn: byDevice, message: TOO_MANY_TRIES }),
  rateLimit('respondentResumeIp', { message: TOO_MANY_TRIES }),
  rejectInvalidJson,
  ctrl.resume,
);

respondentRouter.get('/me', requireRespondent(), ctrl.me);
