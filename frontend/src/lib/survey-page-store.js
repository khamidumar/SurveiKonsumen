/**
 * Halaman survei terakhir per responden di sessionStorage (refresh kembali ke halaman yang
 * sama). Nilai hanya petunjuk: halaman yang dipakai tidak boleh melewati halaman pertama yang
 * belum lengkap menurut jawaban dari server.
 */
export const PAGE_KEY = 'survei.surveyPage.v1';

export function readSurveyPage(respondentKey, storage = globalThis.sessionStorage) {
  try {
    const parsed = JSON.parse(storage.getItem(PAGE_KEY) ?? 'null');
    if (!parsed || parsed.key !== respondentKey || !Number.isInteger(parsed.page)) return null;
    return parsed.page;
  } catch {
    return null;
  }
}

export function writeSurveyPage(respondentKey, page, storage = globalThis.sessionStorage) {
  try {
    storage.setItem(PAGE_KEY, JSON.stringify({ key: respondentKey, page }));
  } catch {
    // storage penuh/terkunci: abaikan
  }
}

/** Halaman awal: halaman tersimpan, dibatasi ke 0..halaman pertama yang belum lengkap. */
export function resolveStartPage(stored, firstIncomplete) {
  if (!Number.isInteger(stored) || stored < 0) return firstIncomplete;
  return Math.min(stored, firstIncomplete);
}
