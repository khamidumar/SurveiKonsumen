import { Router } from 'express';

import { productCreateSchema, productUpdateSchema } from '@survei/shared/validators/product.js';

import * as ctrl from '../../controllers/admin/products.controller.js';
import { MAX_IMAGE_BYTES } from '../../lib/storage/image.js';
import { requireSameOrigin } from '../../middleware/origin-check.js';
import { rateLimit } from '../../middleware/rate-limit.js';
import { singleFile } from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';

export const uploadLimit = rateLimit('adminUpload', {
  keyFn: (req) => `admin-upload:${req.admin.userId}`,
  message: 'Terlalu banyak permintaan upload. Coba lagi sebentar.',
});

export const adminProductsRouter = Router();
adminProductsRouter.get('/products', ctrl.list);
adminProductsRouter.post(
  '/products',
  requireSameOrigin(),
  validate({ body: productCreateSchema }, 'Data produk tidak valid.'),
  ctrl.create,
);
adminProductsRouter.get('/products/:id', ctrl.get);
adminProductsRouter.put(
  '/products/:id',
  requireSameOrigin(),
  validate({ body: productUpdateSchema }, 'Data produk tidak valid.'),
  ctrl.update,
);
adminProductsRouter.delete('/products/:id', requireSameOrigin(), ctrl.remove);
adminProductsRouter.post(
  '/products/:id/photo',
  requireSameOrigin(),
  uploadLimit,
  ctrl.ensureProduct,
  singleFile('file', {
    maxBytes: MAX_IMAGE_BYTES,
    tooLarge: { status: 413, code: 'VALIDATION_ERROR', message: 'Ukuran file melebihi 2 MB.' },
    missingMessage: 'File foto wajib diunggah (field: file).',
  }),
  ctrl.uploadPhoto,
);
