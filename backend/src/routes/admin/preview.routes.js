import { Router } from 'express';

import { purgePreviewSchema, startPreviewSchema } from '@survei/shared/validators/admin-preview.js';

import * as ctrl from '../../controllers/admin/preview.controller.js';
import { requireSameOrigin } from '../../middleware/origin-check.js';
import { rejectInvalidJson } from '../../middleware/reject-invalid-json.js';
import { validate } from '../../middleware/validate.js';

export const adminPreviewRouter = Router();

adminPreviewRouter.post(
  '/preview/start',
  requireSameOrigin(),
  rejectInvalidJson,
  validate({ body: startPreviewSchema }, 'Permintaan pratinjau tidak valid.'),
  ctrl.start,
);
adminPreviewRouter.get('/preview/respondents', ctrl.list);
adminPreviewRouter.post(
  '/preview/purge',
  requireSameOrigin(),
  rejectInvalidJson,
  validate({ body: purgePreviewSchema }, 'Ketik HAPUS untuk mengonfirmasi.'),
  ctrl.purge,
);
