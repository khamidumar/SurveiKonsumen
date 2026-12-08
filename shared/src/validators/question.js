import { z } from 'zod';

import {
  CHOICE_LETTERS,
  CHOICE_MIN_OPTIONS,
  IMAGE_ALT_MAX,
  OPTION_TEXT_MAX,
  QUESTION_TYPE_VALUES,
  SECTION_MAX,
} from '../constants.js';

const labelsSchema = z.record(z.string(), z.string().max(100)).optional();

const optionsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, 'Teks opsi tidak boleh kosong.')
      .max(OPTION_TEXT_MAX, `Teks opsi maksimal ${OPTION_TEXT_MAX} karakter.`),
  )
  .min(CHOICE_MIN_OPTIONS, `Pilihan ganda butuh minimal ${CHOICE_MIN_OPTIONS} opsi.`)
  .max(CHOICE_LETTERS.length, `Pilihan ganda maksimal ${CHOICE_LETTERS.length} opsi.`);

const baseQuestionSchema = z.strictObject({
  text: z
    .string()
    .trim()
    .min(1, 'Teks soal wajib diisi')
    .max(500, 'Teks soal maksimal 500 karakter'),
  order: z.number().int().min(1, 'Urutan harus minimal 1'),
  type: z.enum(QUESTION_TYPE_VALUES).default('LIKERT'),
  section: z
    .string()
    .trim()
    .max(SECTION_MAX, `Nama bagian maksimal ${SECTION_MAX} karakter.`)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null)),
  options: optionsSchema.nullable().optional(),
  otherOption: z.number().int().min(1).max(CHOICE_LETTERS.length).nullable().optional(),
  isReverseCoded: z.boolean().default(false),
  isAttentionCheck: z.boolean().default(false),
  expectedValue: z.number().int().min(1).max(6).nullable().optional(),
  isActive: z.boolean().default(true),
  labels: labelsSchema,
  imageAlt: z
    .string()
    .trim()
    .max(IMAGE_ALT_MAX, `Teks alternatif gambar maksimal ${IMAGE_ALT_MAX} karakter.`)
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? undefined : v || null)),
});

/** Aturan lintas field: attention check (Likert saja), opsi hanya untuk pilihan ganda. */
function withQuestionRules(schema) {
  return schema.superRefine((val, ctx) => {
    if (val.isAttentionCheck && (val.expectedValue === null || val.expectedValue === undefined)) {
      ctx.addIssue({
        code: 'custom',
        path: ['expectedValue'],
        message: 'Nilai yang diharapkan wajib diisi (1-6) untuk attention check.',
      });
    }
    if (val.type === 'CHOICE') {
      if (!val.options) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: `Pilihan ganda butuh minimal ${CHOICE_MIN_OPTIONS} opsi.`,
        });
      } else if (val.otherOption && val.otherOption > val.options.length) {
        ctx.addIssue({
          code: 'custom',
          path: ['otherOption'],
          message: 'Opsi "lain" harus salah satu opsi yang ada.',
        });
      }
      if (val.isAttentionCheck) {
        ctx.addIssue({
          code: 'custom',
          path: ['isAttentionCheck'],
          message: 'Attention check hanya untuk soal skala Likert.',
        });
      }
      if (val.isReverseCoded) {
        ctx.addIssue({
          code: 'custom',
          path: ['isReverseCoded'],
          message: 'Reverse-coded hanya untuk soal skala Likert.',
        });
      }
    } else if (val.options || val.otherOption) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'Soal skala Likert tidak memakai opsi.',
      });
    }
  });
}

export const questionCreateSchema = withQuestionRules(
  baseQuestionSchema.extend({
    code: z
      .string()
      .trim()
      .min(1, 'Kode soal wajib diisi')
      .max(20)
      .regex(/^[A-Za-z0-9_-]+$/, 'Kode soal hanya boleh huruf/angka/_/-'),
  }),
);

export const questionUpdateSchema = withQuestionRules(baseQuestionSchema);

export const questionReorderSchema = z.strictObject({
  orderedIds: z.array(z.string().min(1)).min(1),
});
