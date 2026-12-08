import { http } from '../http.js';

export const startPreview = () => http.post('/api/admin/preview/start', {});
export const listPreviewRespondents = () => http.get('/api/admin/preview/respondents');
export const purgePreview = () => http.post('/api/admin/preview/purge', { confirmation: 'HAPUS' });
