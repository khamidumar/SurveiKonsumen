import { z } from 'zod';

import { DASHBOARD_DAY_OPTIONS } from '../constants.js';

/** `GET /api/admin/stats?days=14|30` (default 14). */
export const statsQuerySchema = z.strictObject({
  days: z
    .enum(DASHBOARD_DAY_OPTIONS.map(String))
    .default(String(DASHBOARD_DAY_OPTIONS[0]))
    .transform(Number),
});
