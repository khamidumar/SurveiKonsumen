import { z } from 'zod';

import { EXPORT_SHEET_NAMES } from '../constants.js';
import { profileStatsQuerySchema } from './admin-profile.js';

export const exportQuerySchema = z
  .strictObject({
    scope: z.enum(['completed', 'all']),
    format: z.enum(['xlsx', 'csv']).default('xlsx'),
    sheet: z.string().optional(),
  })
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
