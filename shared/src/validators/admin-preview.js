import { z } from 'zod';

import { PREVIEW_STAGES } from '../constants.js';

/** Mulai pratinjau dari tahap tertentu; body `{}` = mulai dari data diri (START). */
export const startPreviewSchema = z.strictObject({
  stage: z.enum(PREVIEW_STAGES).default('START'),
});

/** Hapus data pratinjau: wajib mengetik HAPUS (data asli tidak tersentuh). */
export const purgePreviewSchema = z.strictObject({
  confirmation: z.literal('HAPUS'),
});
