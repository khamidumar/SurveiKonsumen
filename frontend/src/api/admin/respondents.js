import { http, qs } from '../http.js';

export const listRespondents = (params) => http.get(`/api/admin/respondents${qs(params)}`);
export const getRespondent = (id) => http.get(`/api/admin/respondents/${encodeURIComponent(id)}`);
export const purgeRespondents = (password) =>
  http.post('/api/admin/danger/purge-respondents', { confirmation: 'HAPUS', password });
export const deleteRespondents = ({ ids, password }) =>
  http.post('/api/admin/respondents/delete', { ids, confirmation: 'HAPUS', password });

/** URL unduhan ekspor (dibuka sebagai tautan unduh; sesi admin lewat cookie). */
export function exportUrl({ scope, format = 'xlsx', sheet }) {
  return `/api/admin/export${qs(format === 'csv' ? { scope, format, sheet } : { scope })}`;
}
