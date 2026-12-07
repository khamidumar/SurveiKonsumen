import { z } from 'zod';

export const answerValueSchema = z.strictObject({
  value: z.number().int().min(1, 'Nilai jawaban minimal 1.').max(6, 'Nilai jawaban maksimal 6.'),
});
