import { http } from '../http.js';

export const login = (email, password) => http.post('/api/admin/auth/login', { email, password });
export const logout = () => http.post('/api/admin/auth/logout');
export const changePassword = (currentPassword, newPassword) =>
  http.post('/api/admin/auth/change-password', { currentPassword, newPassword });
export const getSession = () => http.get('/api/admin/auth/session');
export const forgotPassword = (email) => http.post('/api/admin/auth/forgot-password', { email });
export const verifyResetToken = (token) =>
  http.post('/api/admin/auth/reset-password/verify', { token });
export const resetPassword = (token, newPassword) =>
  http.post('/api/admin/auth/reset-password', { token, newPassword });
