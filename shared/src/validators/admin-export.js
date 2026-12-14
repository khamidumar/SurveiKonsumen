import { z } from 'zod';

import {
  EXPORT_SHEET_NAMES,
  GENDER_VALUES,
  INCOME_RANGE_VALUES,
  PAYLATER_VALUES,
  RESPONDENT_STATUS_VALUES,
} from '../constants.js';
import { AGE_BAND_KEYS, TENDENCY_CODES } from '../profile/config.js';
import { profileStatsQuerySchema } from './admin-profile.js';
import { dateString } from './respondent-filter.js';

const emptyToUndefined = (value) => (value === '' || value === null ? undefined : value);
const optional = (schema) => z.preprocess(emptyToUndefined, schema.optional());

/** Filter menu "Data & Ekspor": dipakai daftar pratinjau dan semua ekspornya. */
const filterShape = {
  status: optional(z.enum(RESPONDENT_STATUS_VALUES)),
  dateFrom: optional(dateString),
  dateTo: optional(dateString),
  gender: optional(z.enum(GENDER_VALUES)),
  usia: optional(z.enum(AGE_BAND_KEYS)),
  pendapatan: optional(z.enum(INCOME_RANGE_VALUES)),
  paylater: optional(z.enum(PAYLATER_VALUES)),
  /** Kecenderungan tertinggi responden. */
  kecenderungan: optional(z.enum(TENDENCY_CODES)),
  /** Buang duplikat, gagal cek perhatian, dan yang terlalu cepat. */
  excludeFlagged: z.preprocess(
    emptyToUndefined,
    z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
  ),
};

const inOrder = (data) => !data.dateFrom || !data.dateTo || data.dateFrom <= data.dateTo;
const ORDER_ERROR = {
  message: 'Tanggal awal tidak boleh setelah tanggal akhir.',
  path: ['dateTo'],
};

const pageNumber = (fallback, max) =>
  z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(max).default(fallback));

/** `GET /api/admin/export/respondents`: daftar responden yang cocok. */
export const dataListQuerySchema = z
  .strictObject({
    ...filterShape,
    page: pageNumber(1, 100_000),
    pageSize: pageNumber(20, 100),
  })
  .refine(inOrder, ORDER_ERROR);

/** `GET /api/admin/export/data-summary`: rangkuman dari filter yang sama. */
export const dataSummaryQuerySchema = z.strictObject(filterShape).refine(inOrder, ORDER_ERROR);

/** `GET /api/admin/export`: 8 sheet (xlsx) atau satu sheet (csv). */
export const exportQuerySchema = z
  .strictObject({
    ...filterShape,
    format: z.enum(['xlsx', 'csv']).default('xlsx'),
    sheet: z.string().optional(),
  })
  .refine(inOrder, ORDER_ERROR)
  .refine(
    (data) => {
      if (data.format === 'csv') {
        return data.sheet !== undefined && EXPORT_SHEET_NAMES.includes(data.sheet);
      }
      // Format XLSX selalu mengekspor semua sheet.
      return data.sheet === undefined;
    },
    {
      message:
        'Format CSV membutuhkan sheet yang valid; format XLSX tidak menerima parameter sheet.',
      path: ['sheet'],
    },
  );

/** `GET /api/admin/export/summary`: filter yang sama dengan panel profil di dashboard. */
export const summaryExportQuerySchema = profileStatsQuerySchema;
