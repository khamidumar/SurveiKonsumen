import { describe, expect, it } from 'vitest';

import { dataExportUrl, dataQuery, dataSummaryUrl, emptyDataFilters } from './data-filters.js';

describe('filter menu Data & Ekspor', () => {
  it('kosong: tanpa parameter', () => {
    expect(dataQuery(emptyDataFilters())).toEqual({});
    expect(dataExportUrl(emptyDataFilters())).toBe('/api/admin/export');
    expect(dataSummaryUrl(emptyDataFilters())).toBe('/api/admin/export/data-summary');
  });

  it('hanya filter terisi yang dikirim; centang data bermasalah jadi "true"', () => {
    const filters = { ...emptyDataFilters(), gender: 'PEREMPUAN', excludeFlagged: true };
    expect(dataQuery(filters)).toEqual({ gender: 'PEREMPUAN', excludeFlagged: 'true' });
    expect(dataExportUrl(filters, { format: 'csv', sheet: 'Data_Responden' })).toBe(
      '/api/admin/export?gender=PEREMPUAN&excludeFlagged=true&format=csv&sheet=Data_Responden',
    );
    expect(dataSummaryUrl(filters)).toBe(
      '/api/admin/export/data-summary?gender=PEREMPUAN&excludeFlagged=true',
    );
  });

  it('xlsx tidak membawa sheet; nama sheet di-encode', () => {
    const filters = emptyDataFilters();
    expect(dataExportUrl(filters, { sheet: 'Log_Perilaku' })).toBe('/api/admin/export');
    expect(dataExportUrl(filters, { format: 'csv', sheet: 'Data Responden' })).toBe(
      '/api/admin/export?format=csv&sheet=Data+Responden',
    );
  });

  it('jumlah filter aktif untuk tombol reset', async () => {
    const { activeFilterCount } = await import('./data-filters.js');
    expect(activeFilterCount(emptyDataFilters())).toBe(0);
    expect(activeFilterCount({ ...emptyDataFilters(), usia: '20_24', excludeFlagged: true })).toBe(
      2,
    );
  });
});
