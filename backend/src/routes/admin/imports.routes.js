import { Router } from 'express';

import { importCommitSchema, photoCommitSchema } from '@survei/shared/validators/import-commit.js';

import * as ctrl from '../../controllers/admin/imports.controller.js';
import { MAX_IMAGE_BYTES } from '../../lib/storage/image.js';
import { MAX_PHOTO_IMPORT_FILES } from '../../lib/storage/photo-import.js';
import { requireSameOrigin } from '../../middleware/origin-check.js';
import { rateLimit } from '../../middleware/rate-limit.js';
import { manyFiles, singleFile } from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';
import { IMPORT_MAX_BYTES } from '../../services/import-common.js';

/** Kuota adminUpload per admin, satu kunci per jenis aksi (sama dengan aplikasi lama). */
const limit = (prefix, message) =>
  rateLimit('adminUpload', { keyFn: (req) => `${prefix}:${req.admin.userId}`, message });

const PREVIEW_MESSAGE = 'Terlalu banyak permintaan pratinjau. Coba lagi sebentar.';
const COMMIT_MESSAGE = 'Terlalu banyak permintaan commit. Coba lagi sebentar.';
const GENERIC_MESSAGE = 'Terlalu banyak permintaan. Coba lagi sebentar.';

const importFile = singleFile('file', {
  maxBytes: IMPORT_MAX_BYTES,
  tooLarge: { status: 400, code: 'PARSE_ERROR', message: 'Ukuran file melebihi batas 5 MB.' },
  missingMessage: 'File Excel/CSV wajib diunggah (field: file).',
});

const photoFiles = manyFiles('files', {
  maxBytes: MAX_IMAGE_BYTES,
  maxCount: MAX_PHOTO_IMPORT_FILES,
  tooManyMessage: `Maksimal ${MAX_PHOTO_IMPORT_FILES} file per unggahan.`,
});

const commitBody = (schema) => validate({ body: schema }, 'Data commit tidak valid.');

/** Dipasang sebelum router produk agar `/products/import/...` tidak tertangkap `/products/:id`. */
export const adminImportsRouter = Router();

adminImportsRouter.get('/products/import/template', ctrl.productTemplate);
adminImportsRouter.post(
  '/products/import/preview',
  requireSameOrigin(),
  limit('admin-import-preview', PREVIEW_MESSAGE),
  importFile,
  ctrl.previewProducts,
);
adminImportsRouter.post(
  '/products/import/commit',
  requireSameOrigin(),
  limit('admin-import-commit', COMMIT_MESSAGE),
  commitBody(importCommitSchema),
  ctrl.commitProducts,
);

adminImportsRouter.get('/questions/import/template', ctrl.questionTemplate);
adminImportsRouter.post(
  '/questions/import/preview',
  requireSameOrigin(),
  limit('admin-qimport-preview', PREVIEW_MESSAGE),
  importFile,
  ctrl.previewQuestions,
);
adminImportsRouter.post(
  '/questions/import/commit',
  requireSameOrigin(),
  limit('admin-qimport-commit', COMMIT_MESSAGE),
  commitBody(importCommitSchema),
  ctrl.commitQuestions,
);

adminImportsRouter.post(
  '/products/photos/preview',
  requireSameOrigin(),
  limit('admin-photo-preview', GENERIC_MESSAGE),
  photoFiles,
  ctrl.previewPhotos,
);
adminImportsRouter.post(
  '/products/photos/commit',
  requireSameOrigin(),
  limit('admin-photo-commit', GENERIC_MESSAGE),
  commitBody(photoCommitSchema),
  ctrl.commitPhotos,
);
adminImportsRouter.get('/products/photos/file', ctrl.photoFile);

adminImportsRouter.post(
  '/questions/images/preview',
  requireSameOrigin(),
  limit('admin-qimage-preview', GENERIC_MESSAGE),
  photoFiles,
  ctrl.previewQuestionImages,
);
adminImportsRouter.post(
  '/questions/images/commit',
  requireSameOrigin(),
  limit('admin-qimage-commit', GENERIC_MESSAGE),
  commitBody(photoCommitSchema),
  ctrl.commitQuestionImages,
);
adminImportsRouter.get('/questions/images/file', ctrl.questionImageFile);
