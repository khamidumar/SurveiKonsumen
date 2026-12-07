import { Router } from 'express';

import {
  questionCreateSchema,
  questionReorderSchema,
  questionUpdateSchema,
} from '@survei/shared/validators/question.js';

import * as ctrl from '../../controllers/admin/questions.controller.js';
import { requireSameOrigin } from '../../middleware/origin-check.js';
import { validate } from '../../middleware/validate.js';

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
