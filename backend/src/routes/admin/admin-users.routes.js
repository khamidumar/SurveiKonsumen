import { Router } from 'express';

import {
  adminIdParamsSchema,
  createAdminBodySchema,
  setTempPasswordBodySchema,
  updateAdminStatusBodySchema,
} from '@survei/shared/validators/admin-users.js';

import * as ctrl from '../../controllers/admin/admin-users.controller.js';
import { requireSameOrigin } from '../../middleware/origin-check.js';
import { validate } from '../../middleware/validate.js';

export const adminUsersRouter = Router();
adminUsersRouter.get('/admins', ctrl.list);
adminUsersRouter.post(
  '/admins',
  requireSameOrigin(),
  validate({ body: createAdminBodySchema }, 'Data akun admin tidak valid.'),
  ctrl.create,
);
adminUsersRouter.patch(
  '/admins/:id',
  requireSameOrigin(),
  validate(
    { params: adminIdParamsSchema, body: updateAdminStatusBodySchema },
    'Data status admin tidak valid.',
  ),
  ctrl.updateStatus,
);
adminUsersRouter.post(
  '/admins/:id/password',
  requireSameOrigin(),
  validate(
    { params: adminIdParamsSchema, body: setTempPasswordBodySchema },
    'Password sementara tidak valid.',
  ),
  ctrl.setPassword,
);
