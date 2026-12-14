import { Router } from 'express';

import { createAdminRouter } from './admin/index.js';
import { eventsRouter } from './events.routes.js';
import { healthRouter } from './health.routes.js';
import { attachPreview } from '../middleware/preview.js';
import { publishChanges } from '../middleware/publish-changes.js';
import { previewRouter } from './preview.routes.js';
import { publicRouter } from './public.routes.js';
import { respondentRouter } from './respondent.routes.js';
import { shopRouter } from './shop.routes.js';
import { surveyRouter } from './survey.routes.js';

export function createApiRouter({ adminStream }) {
  const api = Router();
  api.use(publishChanges);
  api.use(healthRouter);
  api.use(attachPreview);
  api.use(publicRouter);
  api.use(respondentRouter);
  api.use(surveyRouter);
  api.use(shopRouter);
  api.use(eventsRouter);
  api.use(previewRouter);
  api.use('/admin', createAdminRouter({ adminStream }));
  return api;
}
