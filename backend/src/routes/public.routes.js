import { Router } from 'express';

import { getPool } from '../db/pool.js';
import * as settingsRepo from '../repositories/setting.repo.js';

/**
 * GET /api/status — status publik untuk SPA (landing & /mulai). Next.js dulu membaca
 * setting langsung di server component; SPA perlu endpoint kecil ini.
 */
export const publicRouter = Router();
publicRouter.get('/status', async (req, res) => {
  const setting = await settingsRepo.getSettings(getPool());
  res.set('Cache-Control', 'no-store');
  res.json({ surveyOpen: setting.surveyOpen, preview: Boolean(req.preview) });
});
