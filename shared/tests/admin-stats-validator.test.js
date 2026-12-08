import { describe, expect, it } from 'vitest';

import { statsQuerySchema } from '../src/validators/admin-stats.js';

describe('statsQuerySchema', () => {
  it('default 14, menerima 14/30 sebagai angka', () => {
    expect(statsQuerySchema.parse({})).toEqual({ days: 14 });
    expect(statsQuerySchema.parse({ days: '30' })).toEqual({ days: 30 });
  });

  it('menolak nilai lain dan kunci tambahan', () => {
    expect(statsQuerySchema.safeParse({ days: '7' }).success).toBe(false);
    expect(statsQuerySchema.safeParse({ days: '14', x: '1' }).success).toBe(false);
  });
});
