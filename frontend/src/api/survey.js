import { http, REQUEST_TIMEOUT_MS as timeout } from './http.js';

export const getSurveyQuestions = () => http.get('/api/survey/questions');
/** `answer` = `{ value, otherText? }`; `otherText` hanya untuk opsi "lain" (PRD v1.9). */
export const saveSurveyAnswer = (questionId, { value, otherText = null }) =>
  http.put(
    `/api/survey/answers/${encodeURIComponent(questionId)}`,
    { value, ...(otherText ? { otherText } : {}) },
    { timeout },
  );
export const submitSurvey = () => http.post('/api/survey/submit');
