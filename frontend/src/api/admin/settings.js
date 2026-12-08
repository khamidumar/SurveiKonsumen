import { http } from '../http.js';

export const getSettings = () => http.get('/api/admin/settings');
export const updateSettings = (payload) => http.put('/api/admin/settings', payload);
export const getStats = ({ days = 14 } = {}) => http.get(`/api/admin/stats?days=${days}`);
export const getShoppingStats = () => http.get('/api/admin/stats/shopping');
