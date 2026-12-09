import { Router } from 'express';

import {
  changePasswordBodySchema,
  forgotPasswordBodySchema,
  loginBodySchema,
  resetPasswordBodySchema,
  verifyResetTokenBodySchema,
} from '@survei/shared/validators/admin-auth.js';

import * as ctrl from '../../controllers/admin/auth.controller.js';
import { requireSameOrigin } from '../../middleware/origin-check.js';
import { requireAdmin } from '../../middleware/require-admin.js';
import { validate } from '../../middleware/validate.js';

/** Login tidak memerlukan sesi; urutan cek sama dengan aplikasi lama: body (400) lalu Origin (403). */
export const adminLoginRouter = Router();
adminLoginRouter.post(
  '/auth/login',
  validate({ body: loginBodySchema }, 'Format permintaan login tidak valid.'),
  requireSameOrigin('Verifikasi Origin gagal (potensi CSRF).'),
  ctrl.login,
);

/** Lupa password juga tanpa sesi (PRD v1.17 FR-A-06). */
adminLoginRouter.post(
  '/auth/forgot-password',
  requireSameOrigin(),
  validate({ body: forgotPasswordBodySchema }, 'Format email tidak valid.'),
  ctrl.forgotPassword,
);
adminLoginRouter.post(
  '/auth/reset-password/verify',
  requireSameOrigin(),
  validate({ body: verifyResetTokenBodySchema }, 'Link reset password tidak valid.'),
  ctrl.verifyResetToken,
);
adminLoginRouter.post(
  '/auth/reset-password',
  requireSameOrigin(),
  validate({ body: resetPasswordBodySchema }, 'Data password baru tidak valid.'),
  ctrl.resetPassword,
);

/** Route auth yang membutuhkan sesi (dipasang setelah requireAdmin). */
export const adminAuthRouter = Router();
adminAuthRouter.post('/auth/logout', requireSameOrigin(), ctrl.logout);
adminAuthRouter.post(
  '/auth/change-password',
  requireSameOrigin('Verifikasi Origin gagal (potensi CSRF).'),
  validate({ body: changePasswordBodySchema }, 'Format password baru tidak valid.'),
  ctrl.changePassword,
);
adminAuthRouter.get('/auth/session', ctrl.session);

export { requireAdmin };
