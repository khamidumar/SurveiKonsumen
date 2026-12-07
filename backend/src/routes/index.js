import { Router } from 'express';

import { createAdminRouter } from './admin/index.js';
import { eventsRouter } from './events.routes.js';
import { healthRouter } from './health.routes.js';
import { publicRouter } from './public.routes.js';
import { respondentRouter } from './respondent.routes.js';
import { shopRouter } from './shop.routes.js';
import { surveyRouter } from './survey.routes.js';

export function createApiRouter() {
  const api = Router();
  api.use(healthRouter);
  api.use(publicRouter);
  api.use(respondentRouter);
  api.use(surveyRouter);
  api.use(shopRouter);
  api.use(eventsRouter);
  api.use('/admin', createAdminRouter());
  return api;
}
