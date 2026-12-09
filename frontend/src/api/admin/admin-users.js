import { http } from '../http.js';

export const listAdmins = () => http.get('/api/admin/admins');
export const createAdmin = (email, password) => http.post('/api/admin/admins', { email, password });
export const setAdminActive = (id, isActive) => http.patch(`/api/admin/admins/${id}`, { isActive });
export const setTempPassword = (id, password) =>
  http.post(`/api/admin/admins/${id}/password`, { password });
