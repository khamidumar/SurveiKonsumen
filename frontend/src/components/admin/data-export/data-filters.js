import { qs } from '@/api/http.js';

/** Filter menu "Data & Ekspor"; nilai kosong = tidak disaring. */
export const emptyDataFilters = () => ({
  status: '',
  dateFrom: '',
  dateTo: '',
  gender: '',
  usia: '',
  pendapatan: '',
  paylater: '',
  kecenderungan: '',
  excludeFlagged: false,
});

const TEXT_KEYS = [
  'status',
  'dateFrom',
  'dateTo',
  'gender',
  'usia',
  'pendapatan',
  'paylater',
  'kecenderungan',
];

/** Pilihan tambahan di daftar sheet CSV; bukan sheet data, diunduh sebagai Excel tanpa filter. */
export const GUIDE_SHEET = 'Panduan_Kecenderungan';
export const guideUrl = '/api/admin/export/guide';

/** Parameter query API: hanya filter yang terisi, urutan tetap. */
export function dataQuery(filters) {
  const params = {};
  for (const key of TEXT_KEYS) if (filters[key]) params[key] = filters[key];
  if (filters.excludeFlagged) params.excludeFlagged = 'true';
  return params;
}

export const activeFilterCount = (filters) => Object.keys(dataQuery(filters)).length;

/** Excel 8 sheet (tanpa `format`) atau CSV satu sheet, dengan filter yang sama. */
export function dataExportUrl(filters, { format, sheet } = {}) {
  const extra = format === 'csv' ? { format, sheet } : {};
  return `/api/admin/export${qs({ ...dataQuery(filters), ...extra })}`;
}

export const dataSummaryUrl = (filters) =>
  `/api/admin/export/data-summary${qs(dataQuery(filters))}`;
