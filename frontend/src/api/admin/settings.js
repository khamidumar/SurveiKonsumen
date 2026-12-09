import { http } from '../http.js';

export const getSettings = () => http.get('/api/admin/settings');
export const updateSettings = (payload) => http.put('/api/admin/settings', payload);
export const getStats = ({ days = 14 } = {}) => http.get(`/api/admin/stats?days=${days}`);
export const getShoppingStats = () => http.get('/api/admin/stats/shopping');

/** Filter kosong tidak dikirim; server menolak parameter asing (strict). */
export function getProfileStats({ gender, pendapatan, usia, groupBy, includeFlagged } = {}) {
  const params = new URLSearchParams();
  if (gender) params.set('gender', gender);
  if (pendapatan) params.set('pendapatan', pendapatan);
  if (usia) params.set('usia', usia);
  if (groupBy) params.set('groupBy', groupBy);
  if (includeFlagged) params.set('includeFlagged', 'true');
  const query = params.toString();
  return http.get(`/api/admin/stats/profile${query ? `?${query}` : ''}`);
}
