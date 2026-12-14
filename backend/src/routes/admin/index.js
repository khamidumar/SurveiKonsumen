import { Router } from 'express';

import { requireAdmin } from '../../middleware/require-admin.js';
import { adminUsersRouter } from './admin-users.routes.js';
import { adminAuthRouter, adminLoginRouter } from './auth.routes.js';
import { adminImportsRouter } from './imports.routes.js';
import { adminPreviewRouter } from './preview.routes.js';
import { adminProductsRouter } from './products.routes.js';
import { adminQuestionsRouter } from './questions.routes.js';
import { adminRespondentsRouter } from './respondents.routes.js';
import { adminSettingsRouter } from './settings.routes.js';

/**
 * Semua /api/admin/** kecuali login dan lupa/reset password wajib sesi admin (401).
 * Urutan sama dengan proxy aplikasi lama: sesi dicek sebelum Origin dan body.
 */
export function createAdminRouter({ adminStream }) {
  const admin = Router();
  admin.use(adminLoginRouter);
  admin.use(requireAdmin);
  admin.get('/stream', adminStream.handler);
  admin.use(adminAuthRouter);
  admin.use(adminUsersRouter);
  admin.use(adminSettingsRouter);
  // Impor dipasang lebih dulu: `/products/import/...` & `/products/photos/...` bukan `/products/:id`.
  admin.use(adminImportsRouter);
  admin.use(adminQuestionsRouter);
  admin.use(adminProductsRouter);
  admin.use(adminRespondentsRouter);
  admin.use(adminPreviewRouter);
  return admin;
}
