import { z } from 'zod';

import { GENDER_VALUES, RESPONDENT_STATUS_VALUES } from '../constants.js';

export const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD.')
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, 'Tanggal tidak valid.');

const emptyToUndefined = (value) => (value === '' || value === null ? undefined : value);

const optionalNumber = (fallback, min, max) =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? undefined : value),
    z.coerce.number().int().min(min).max(max).default(fallback),
  );

/** Kolom sortir yang diizinkan (daftar putih). */
export const RESPONDENT_SORT_FIELDS = [
  'startedAt',
  'surveyDoneAt',
  'finishedAt',
  'nama',
  'usia',
  'status',
];

export const respondentFilterSchema = z
  .strictObject({
    status: z.preprocess(emptyToUndefined, z.enum(RESPONDENT_STATUS_VALUES).optional()),
    gender: z.preprocess(emptyToUndefined, z.enum(GENDER_VALUES).optional()),
    dateFrom: z.preprocess(emptyToUndefined, dateString.optional()),
    dateTo: z.preprocess(emptyToUndefined, dateString.optional()),
    q: z.preprocess(
      (value) => (typeof value === 'string' ? value.trim() : value),
      z
        .string()
        .max(120, 'Pencarian maksimal 120 karakter.')
        .optional()
        .transform((value) => (value === '' ? undefined : value)),
    ),
    sort: z.preprocess(emptyToUndefined, z.enum(RESPONDENT_SORT_FIELDS).default('startedAt')),
    order: z.preprocess(emptyToUndefined, z.enum(['asc', 'desc']).default('desc')),
    page: optionalNumber(1, 1, 100_000),
    pageSize: optionalNumber(20, 1, 100),
  })
  .refine((data) => !data.dateFrom || !data.dateTo || data.dateFrom <= data.dateTo, {
    message: 'Tanggal awal tidak boleh setelah tanggal akhir.',
    path: ['dateTo'],
  });
