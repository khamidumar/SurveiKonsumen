import { http } from './http.js';

export const getSurveyQuestions = () => http.get('/api/survey/questions');
export const saveSurveyAnswer = (questionId, value) =>
  http.put(`/api/survey/answers/${encodeURIComponent(questionId)}`, { value });
export const submitSurvey = () => http.post('/api/survey/submit');
