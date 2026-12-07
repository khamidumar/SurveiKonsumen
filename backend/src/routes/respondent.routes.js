import { Router } from 'express';

import { registrationSchema } from '@survei/shared/validators/respondent.js';

import * as ctrl from '../controllers/respondent.controller.js';
import { requireSameOrigin } from '../middleware/origin-check.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { rejectInvalidJson } from '../middleware/reject-invalid-json.js';
import { requireRespondent } from '../middleware/require-respondent.js';
import { validate } from '../middleware/validate.js';

const firstIssue = (error) => error.issues[0]?.message ?? 'Data registrasi tidak valid.';

export const respondentRouter = Router();

// Urutan sama dengan aplikasi lama: rate limit → survei dibuka → JSON → validasi.
respondentRouter.post(
  '/respondents',
  requireSameOrigin(),
  rateLimit('respondentRegistration'),
  ctrl.checkOpen,
  rejectInvalidJson,
  validate({ body: registrationSchema }, firstIssue),
  ctrl.register,
);

respondentRouter.post(
  '/respondents/resume',
  requireSameOrigin(),
  rateLimit('respondentResume', {
    message: 'Terlalu banyak percobaan. Coba lagi sebentar lagi.',
  }),
  rejectInvalidJson,
  ctrl.resume,
);

respondentRouter.get('/me', requireRespondent(), ctrl.me);
