import { Router } from 'express';

import { answerValueSchema } from '@survei/shared/validators/survey.js';

import * as ctrl from '../controllers/survey.controller.js';
import { requireSameOrigin } from '../middleware/origin-check.js';
import { respondentWriteLimit } from '../middleware/rate-limit.js';
import { requireRespondent } from '../middleware/require-respondent.js';
import { validate } from '../middleware/validate.js';

const surveying = requireRespondent(['SURVEYING']);

export const surveyRouter = Router();
surveyRouter.get('/survey/questions', surveying, ctrl.questions);
surveyRouter.put(
  '/survey/answers/:questionId',
  surveying,
  requireSameOrigin(),
  respondentWriteLimit,
  validate({ body: answerValueSchema }, 'Nilai jawaban harus bilangan bulat 1 sampai 6.'),
  ctrl.saveAnswer,
);
surveyRouter.post(
  '/survey/submit',
  surveying,
  requireSameOrigin(),
  respondentWriteLimit,
  ctrl.submit,
);
