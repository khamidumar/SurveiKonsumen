import { reactive } from 'vue';

import { saveSurveyAnswer } from '@/api/survey.js';

const RETRY_DELAYS = [400, 900, 1600];
const NON_RETRYABLE = new Set([400, 401, 403, 404]);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Autosave jawaban dengan retry 3× (jeda 400/900/1600 ms) untuk kegagalan jaringan/5xx.
 * `states[questionId]`: 'saving' | 'saved' | 'error' | undefined. `onForbidden(nextRoute)`
 * dipanggil bila server menolak karena status responden sudah berubah.
 */
export function useAnswerAutosave({ onForbidden } = {}) {
  const states = reactive({});
  const timers = {};

  async function save(questionId, value) {
    states[questionId] = 'saving';
    for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt += 1) {
      try {
        await saveSurveyAnswer(questionId, value);
        states[questionId] = 'saved';
        clearTimeout(timers[questionId]);
        timers[questionId] = setTimeout(() => {
          if (states[questionId] === 'saved') delete states[questionId];
        }, 1500);
        return true;
      } catch (error) {
        if (NON_RETRYABLE.has(error.status)) {
          if (error.status === 403 && error.details?.nextRoute)
            onForbidden?.(error.details.nextRoute);
          states[questionId] = 'error';
          return false;
        }
      }
      if (attempt < RETRY_DELAYS.length) await wait(RETRY_DELAYS[attempt]);
    }
    states[questionId] = 'error';
    return false;
  }

  return { states, save };
}
