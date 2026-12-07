import { http } from '../http.js';

export const listQuestions = () => http.get('/api/admin/questions');
export const createQuestion = (payload) => http.post('/api/admin/questions', payload);
export const updateQuestion = (id, payload) => http.put(`/api/admin/questions/${id}`, payload);
export const deleteQuestion = (id) => http.delete(`/api/admin/questions/${id}`);
export const reorderQuestions = (orderedIds) =>
  http.post('/api/admin/questions/reorder', { orderedIds });
