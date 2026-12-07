import { Router } from 'express';

import { getPool } from '../db/pool.js';

export const healthRouter = Router();

healthRouter.get('/health', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    await getPool().query('SELECT 1');
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  } catch (error) {
    req.log?.error({ err: { message: error.message } }, '[health] database check failed');
    res.status(500).json({ status: 'error', message: 'Database tidak dapat dihubungi.' });
  }
});
