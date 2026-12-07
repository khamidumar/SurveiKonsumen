import { z } from 'zod';

const labelsSchema = z.record(z.string(), z.string().max(100)).optional();

const baseQuestionSchema = z.strictObject({
  text: z
    .string()
    .trim()
    .min(1, 'Teks soal wajib diisi')
    .max(500, 'Teks soal maksimal 500 karakter'),
  order: z.number().int().min(1, 'Urutan harus minimal 1'),
  isReverseCoded: z.boolean().default(false),
  isAttentionCheck: z.boolean().default(false),
  expectedValue: z.number().int().min(1).max(6).nullable().optional(),
  isActive: z.boolean().default(true),
  labels: labelsSchema,
});

function withAttentionCheckRule(schema) {
  return schema.superRefine((val, ctx) => {
    if (val.isAttentionCheck && (val.expectedValue === null || val.expectedValue === undefined)) {
      ctx.addIssue({
        code: 'custom',
        path: ['expectedValue'],
        message: 'Nilai yang diharapkan wajib diisi (1-6) untuk attention check.',
      });
    }
  });
}

export const questionCreateSchema = withAttentionCheckRule(
  baseQuestionSchema.extend({
    code: z
      .string()
      .trim()
      .min(1, 'Kode soal wajib diisi')
      .max(20)
      .regex(/^[A-Za-z0-9_-]+$/, 'Kode soal hanya boleh huruf/angka/_/-'),
  }),
);

export const questionUpdateSchema = withAttentionCheckRule(baseQuestionSchema);

export const questionReorderSchema = z.strictObject({
  orderedIds: z.array(z.string().min(1)).min(1),
});
