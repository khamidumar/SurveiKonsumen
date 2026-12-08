import { reactive } from 'vue';

import { saveSurveyAnswer } from '@/api/survey.js';

const RETRY_DELAYS = [400, 900, 1600];
const NON_RETRYABLE = new Set([400, 401, 403, 404]);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Autosave jawaban dengan retry 3× (jeda 400/900/1600 ms) untuk kegagalan jaringan/5xx.
 * Satu soal hanya punya satu permintaan berjalan; perubahan yang masuk selama itu digabung
 * dan dikirim sesudahnya (jawaban terakhir yang menang, urutan ke server terjaga).
 * `states[questionId]`: 'saving' | 'saved' | 'error' | undefined. `onForbidden(nextRoute)`
 * dipanggil bila server menolak karena status responden sudah berubah.
 */
export function useAnswerAutosave({ onForbidden } = {}) {
  const states = reactive({});
  const timers = {};
  const pending = new Map();
  const drains = new Map();

  async function send(questionId, answer) {
    for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt += 1) {
      try {
        await saveSurveyAnswer(questionId, answer);
        return true;
      } catch (error) {
        if (NON_RETRYABLE.has(error.status)) {
          if (error.status === 403 && error.details?.nextRoute)
            onForbidden?.(error.details.nextRoute);
          return false;
        }
      }
      if (attempt < RETRY_DELAYS.length) await wait(RETRY_DELAYS[attempt]);
    }
    return false;
  }

  async function drain(questionId) {
    let ok = true;
    while (pending.has(questionId)) {
      const answer = pending.get(questionId);
      pending.delete(questionId);
      ok = await send(questionId, answer);
    }
    // Sinkron dengan pemeriksaan `pending` terakhir: simpanan baru setelah ini memulai antrean baru.
    drains.delete(questionId);
    states[questionId] = ok ? 'saved' : 'error';
    clearTimeout(timers[questionId]);
    if (ok) {
      timers[questionId] = setTimeout(() => {
        if (states[questionId] === 'saved') delete states[questionId];
      }, 1500);
    }
    return ok;
  }

  /** Simpan `{ value, otherText }`. Mengembalikan promise selesai (true bila tersimpan). */
  function save(questionId, answer) {
    pending.set(questionId, answer);
    states[questionId] = 'saving';
    if (drains.has(questionId)) return drains.get(questionId);
    const done = drain(questionId);
    drains.set(questionId, done);
    return done;
  }

  /** Tunggu semua penyimpanan yang sedang berjalan (dipakai sebelum submit). */
  const idle = () => Promise.all([...drains.values()]);

  return { states, save, idle };
}
