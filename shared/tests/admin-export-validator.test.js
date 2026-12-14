import { describe, expect, it } from 'vitest';

import { dataListQuerySchema, exportQuerySchema } from '../src/validators/admin-export.js';

const list = (query) => dataListQuerySchema.safeParse(query);
const exp = (query) => exportQuerySchema.safeParse(query);

const FULL = {
  status: 'COMPLETED',
  dateFrom: '2026-12-01',
  dateTo: '2026-12-14',
  gender: 'PEREMPUAN',
  usia: '20_24',
  pendapatan: '1_3JT',
  paylater: 'SESEKALI',
  kecenderungan: 'H',
  excludeFlagged: 'true',
};

describe('filter data ekspor', () => {
  it('tanpa parameter: semua responden, data bermasalah ikut', () => {
    expect(exp({}).data).toEqual({ excludeFlagged: false, format: 'xlsx' });
    expect(list({}).data).toEqual({ excludeFlagged: false, page: 1, pageSize: 20 });
  });

  it('menerima semua filter', () => {
    expect(list({ ...FULL, page: '2' }).data).toMatchObject({
      ...FULL,
      excludeFlagged: true,
      page: 2,
    });
  });

  it('string kosong dianggap tidak diisi', () => {
    const empty = Object.fromEntries(Object.keys(FULL).map((key) => [key, '']));
    expect(list(empty).data).toEqual({ excludeFlagged: false, page: 1, pageSize: 20 });
  });

  it('menolak nilai di luar daftar, parameter lama, dan rentang tanggal terbalik', () => {
    for (const query of [
      { status: 'SELESAI' },
      { gender: 'X' },
      { usia: '20-24' },
      { pendapatan: '1' },
      { paylater: 'YA' },
      { kecenderungan: 'MIX' },
      { excludeFlagged: '1' },
      { dateFrom: '2026-02-30' },
      { dateFrom: '2026-12-02', dateTo: '2026-12-01' },
      { scope: 'all' },
    ]) {
      expect(list(query).success, JSON.stringify(query)).toBe(false);
      expect(exp(query).success, JSON.stringify(query)).toBe(false);
    }
  });

  it('CSV wajib satu sheet sah; XLSX tidak menerima sheet', () => {
    expect(exp({ format: 'csv', sheet: 'Data_Responden' }).success).toBe(true);
    expect(exp({ format: 'csv' }).success).toBe(false);
    expect(exp({ format: 'csv', sheet: 'Salah' }).success).toBe(false);
    expect(exp({ sheet: 'Kamus_Soal' }).success).toBe(false);
  });
});
