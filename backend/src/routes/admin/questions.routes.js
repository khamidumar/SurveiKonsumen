import { Router } from 'express';

import {
  questionCreateSchema,
  questionReorderSchema,
  questionUpdateSchema,
} from '@survei/shared/validators/question.js';

import * as ctrl from '../../controllers/admin/questions.controller.js';
import { MAX_IMAGE_BYTES } from '../../lib/storage/image.js';
import { requireSameOrigin } from '../../middleware/origin-check.js';
import { singleFile } from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';
import { uploadLimit } from './products.routes.js';

export const adminQuestionsRouter = Router();
adminQuestionsRouter.get('/questions', ctrl.list);
adminQuestionsRouter.post(
  '/questions',
  requireSameOrigin(),
  validate({ body: questionCreateSchema }, 'Data soal tidak valid.'),
  ctrl.create,
);
adminQuestionsRouter.post(
  '/questions/reorder',
  requireSameOrigin(),
  validate({ body: questionReorderSchema }, 'Data urutan tidak valid.'),
  ctrl.reorder,
);
adminQuestionsRouter.put(
  '/questions/:id',
  requireSameOrigin(),
  validate({ body: questionUpdateSchema }, 'Data soal tidak valid.'),
  ctrl.update,
);
adminQuestionsRouter.delete('/questions/:id', requireSameOrigin(), ctrl.remove);
adminQuestionsRouter.post(
  '/questions/:id/image',
  requireSameOrigin(),
  uploadLimit,
  ctrl.ensureQuestion,
  singleFile('file', {
    maxBytes: MAX_IMAGE_BYTES,
    tooLarge: { status: 413, code: 'VALIDATION_ERROR', message: 'Ukuran file melebihi 2 MB.' },
    missingMessage: 'File gambar wajib diunggah (field: file).',
  }),
  ctrl.uploadImage,
);
adminQuestionsRouter.delete('/questions/:id/image', requireSameOrigin(), ctrl.removeImage);
