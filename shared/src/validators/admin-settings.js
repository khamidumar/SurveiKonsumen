import { z } from 'zod';

import { PAGINATION_MODE_VALUES, QUESTIONS_PER_PAGE_VALUES } from '../constants.js';

export const adminSettingsUpdateSchema = z.strictObject({
  saldoAwal: z.number().int().min(0, 'saldoAwal harus >= 0.').max(1_000_000_000),
  maxQtyPerProduct: z.number().int().min(1, 'maxQtyPerProduct harus >= 1.').max(100),
  surveyOpen: z.boolean(),
  randomizeQuestionOrder: z.boolean(),
  randomizeCatalogOrder: z.boolean(),
  paginationMode: z.enum(PAGINATION_MODE_VALUES, { message: 'Mode halaman survei tidak dikenal.' }),
  questionsPerPage: z
    .number()
    .int()
    .refine((n) => QUESTIONS_PER_PAGE_VALUES.includes(n), {
      message: `Soal per halaman harus salah satu dari ${QUESTIONS_PER_PAGE_VALUES.join(', ')}.`,
    }),
});
