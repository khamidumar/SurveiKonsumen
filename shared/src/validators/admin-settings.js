import { z } from 'zod';

export const adminSettingsUpdateSchema = z.strictObject({
  saldoAwal: z.number().int().min(0, 'saldoAwal harus >= 0.').max(1_000_000_000),
  catalogSize: z.number().int().min(1, 'catalogSize harus >= 1.').max(100),
  dominantRatio: z.number().int().min(0, 'dominantRatio harus >= 0.').max(100),
  maxQtyPerProduct: z.number().int().min(1, 'maxQtyPerProduct harus >= 1.').max(100),
  surveyOpen: z.boolean(),
  randomizeQuestionOrder: z.boolean(),
  randomizeCatalogOrder: z.boolean(),
});
