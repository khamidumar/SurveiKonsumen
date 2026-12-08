import { http } from '../http.js';

export const startPreview = (stage = 'START') => http.post('/api/admin/preview/start', { stage });
export const listPreviewRespondents = () => http.get('/api/admin/preview/respondents');
export const purgePreview = () => http.post('/api/admin/preview/purge', { confirmation: 'HAPUS' });
