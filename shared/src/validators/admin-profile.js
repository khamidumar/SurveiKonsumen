import { z } from 'zod';

import { GENDER_VALUES, INCOME_RANGE_VALUES } from '../constants.js';
import { GROUP_BY_VALUES } from '../profile/aggregate.js';
import { AGE_BAND_KEYS } from '../profile/config.js';

const emptyToUndefined = (value) => (value === '' || value === null ? undefined : value);

/**
 * `GET /api/admin/stats/profile`: filter opsional + pengelompokan sebaran tipe pembeli.
 * `includeFlagged=true` menyertakan responden terlalu cepat, gagal cek perhatian, atau duplikat.
 */
export const profileStatsQuerySchema = z.strictObject({
  gender: z.preprocess(emptyToUndefined, z.enum(GENDER_VALUES).optional()),
  pendapatan: z.preprocess(emptyToUndefined, z.enum(INCOME_RANGE_VALUES).optional()),
  usia: z.preprocess(emptyToUndefined, z.enum(AGE_BAND_KEYS).optional()),
  groupBy: z.preprocess(emptyToUndefined, z.enum(GROUP_BY_VALUES).default('none')),
  includeFlagged: z.preprocess(
    emptyToUndefined,
    z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
  ),
});
