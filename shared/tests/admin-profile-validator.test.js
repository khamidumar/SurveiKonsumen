import { describe, expect, it } from 'vitest';

import { profileStatsQuerySchema } from '../src/validators/admin-profile.js';

const parse = (query) => profileStatsQuerySchema.safeParse(query);

describe('profileStatsQuerySchema', () => {
  it('default: tanpa filter, tanpa pengelompokan, respons bermasalah dikecualikan', () => {
    const res = parse({});
    expect(res.success).toBe(true);
    expect(res.data).toEqual({ groupBy: 'none', includeFlagged: false });
  });

  it('menerima filter dan pengelompokan yang sah', () => {
    const res = parse({
      gender: 'PEREMPUAN',
      pendapatan: '3_5JT',
      usia: '25_29',
      groupBy: 'gender_usia',
      includeFlagged: 'true',
    });
    expect(res.success).toBe(true);
    expect(res.data.includeFlagged).toBe(true);
    expect(res.data.groupBy).toBe('gender_usia');
  });

  it('string kosong dianggap tidak diisi', () => {
    const res = parse({ gender: '', usia: '', groupBy: '', includeFlagged: '' });
    expect(res.success).toBe(true);
    expect(res.data).toEqual({ groupBy: 'none', includeFlagged: false });
  });

  it.each([
    [{ gender: 'LAIN' }],
    [{ pendapatan: '1_JUTA' }],
    [{ usia: '20-24' }],
    [{ groupBy: 'agama' }],
    [{ includeFlagged: 'ya' }],
    [{ includeFlagged: '1' }],
    [{ foo: 'bar' }],
  ])('menolak nilai atau kunci asing %j', (query) => {
    expect(parse(query).success).toBe(false);
  });
});
