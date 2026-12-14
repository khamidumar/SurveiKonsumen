import { describe, expect, it } from 'vitest';

import {
  attentionLabel,
  durationLabel,
  emptyRespondentFilters,
  keepVisible,
  nextSort,
  metaText,
  respondentQuery,
  yesNo,
} from './respondent-format.js';

describe('format responden admin', () => {
  it('query hanya berisi filter yang terisi', () => {
    const f = { ...emptyRespondentFilters(), q: '  Budi ', status: 'COMPLETED' };
    expect(respondentQuery(f, 2)).toEqual({
      sort: 'startedAt',
      order: 'desc',
      page: 2,
      pageSize: 20,
      status: 'COMPLETED',
      q: 'Budi',
    });
  });

  it('sortir: kolom baru naik, kolom sama dibalik', () => {
    expect(nextSort({ sort: 'startedAt', order: 'desc' }, 'nama')).toEqual({
      sort: 'nama',
      order: 'asc',
    });
    expect(nextSort({ sort: 'nama', order: 'asc' }, 'nama')).toEqual({
      sort: 'nama',
      order: 'desc',
    });
  });

  it('durasi menit format Indonesia', () => {
    expect(durationLabel(12.5)).toBe('12,5 menit');
    expect(durationLabel(null)).toBe('-');
  });
});

describe('helper detail & ekspor', () => {
  it('ya/tidak, attention, meta', () => {
    expect(yesNo(true)).toBe('Ya');
    expect(yesNo(false)).toBe('Tidak');
    expect(attentionLabel(null)).toBe('-');
    expect(attentionLabel(false)).toBe('Gagal');
    expect(metaText(null)).toBe('-');
    expect(metaText({ kategori: 'Baju' })).toBe('{"kategori":"Baju"}');
  });
});

describe('pilihan responden setelah daftar disegarkan', () => {
  it('membuang id yang tidak tampil lagi', () => {
    expect(keepVisible(['a', 'b'], [{ id: 'b' }, { id: 'c' }])).toEqual(['b']);
  });
});
