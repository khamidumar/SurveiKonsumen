import { z } from 'zod';

/** Commit impor produk/soal dari token pratinjau. */
export const importCommitSchema = z.strictObject({
  importToken: z.string().min(1),
  mode: z.enum(['all', 'validOnly']).default('validOnly'),
});

/** Commit impor foto massal dari token pratinjau. */
export const photoCommitSchema = z.strictObject({
  importToken: z.string().min(1),
  overwriteExisting: z.boolean().default(false),
});
