import { Router } from 'express';

import { eventsBatchSchema } from '@survei/shared/validators/event.js';

import * as ctrl from '../controllers/events.controller.js';
import { clientIp } from '../lib/client-ip.js';
import { requireSameOrigin } from '../middleware/origin-check.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { rejectInvalidJson } from '../middleware/reject-invalid-json.js';
import { requireRespondent } from '../middleware/require-respondent.js';
import { validate } from '../middleware/validate.js';

const firstIssue = (error) => error.issues[0]?.message ?? 'Data event tidak valid.';

export const eventsRouter = Router();

// Semua status lolos guard; status yang tidak aktif diabaikan diam-diam di service.
eventsRouter.post(
  '/events',
  requireRespondent(),
  requireSameOrigin(),
  rateLimit('respondentEvents', { keyFn: (req) => `rid:${req.respondent.id}` }),
  rateLimit('respondentEventsIp', { keyFn: (req) => `ip:${clientIp(req)}` }),
  rejectInvalidJson,
  validate({ body: eventsBatchSchema }, firstIssue),
  ctrl.create,
);
