import { z } from 'zod';

import { OTHER_TEXT_MAX } from '../constants.js';

/**
 * Autosave satu jawaban. `value` = angka Likert 1–6 atau nomor opsi pilihan ganda (A=1 … F=6).
 * `otherText` hanya untuk opsi "lain"; boleh kosong saat autosave, tetapi wajib terisi saat submit.
 */
export const answerValueSchema = z.strictObject({
  value: z.number().int().min(1, 'Nilai jawaban minimal 1.').max(6, 'Nilai jawaban maksimal 6.'),
  otherText: z
    .string()
    .trim()
    .max(OTHER_TEXT_MAX, `Jawaban lainnya maksimal ${OTHER_TEXT_MAX} karakter.`)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null)),
});
