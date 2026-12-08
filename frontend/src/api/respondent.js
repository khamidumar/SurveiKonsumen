import { http } from './http.js';

export const getPublicStatus = () => http.get('/api/status');
export const registerRespondent = (body) => http.post('/api/respondents', body);
export const resumeSession = (code) => http.post('/api/respondents/resume', { code });
export const getMe = () => http.get('/api/me');
export const stopPreview = () => http.post('/api/preview/stop', {});
