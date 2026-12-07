import { http } from '../http.js';

export const getSettings = () => http.get('/api/admin/settings');
export const updateSettings = (payload) => http.put('/api/admin/settings', payload);
export const getStats = () => http.get('/api/admin/stats');
