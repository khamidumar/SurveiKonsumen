import { Router } from 'express';

import { adminSettingsUpdateSchema } from '@survei/shared/validators/admin-settings.js';

import * as ctrl from '../../controllers/admin/settings.controller.js';
import { requireSameOrigin } from '../../middleware/origin-check.js';
import { validate } from '../../middleware/validate.js';

export const adminSettingsRouter = Router();
adminSettingsRouter.get('/settings', ctrl.getSettings);
adminSettingsRouter.put(
  '/settings',
  requireSameOrigin(),
  validate({ body: adminSettingsUpdateSchema }, 'Data pengaturan tidak valid.'),
  ctrl.updateSettings,
);
adminSettingsRouter.get('/stats', ctrl.getStats);
