import { describe, expect, it } from 'vitest';

import {
  PAGE_KEY,
  readSurveyPage,
  resolveStartPage,
  writeSurveyPage,
} from './survey-page-store.js';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
  };
}

describe('survey-page-store', () => {
  it('menyimpan dan membaca halaman milik responden yang sama saja', () => {
    const storage = memoryStorage();
    writeSurveyPage('a:b:60', 3, storage);
    expect(readSurveyPage('a:b:60', storage)).toBe(3);
    expect(readSurveyPage('x:y:60', storage)).toBeNull();
  });

  it('nilai rusak diabaikan', () => {
    const storage = memoryStorage();
    storage.setItem(PAGE_KEY, '{bukan json');
    expect(readSurveyPage('a', storage)).toBeNull();
    storage.setItem(PAGE_KEY, JSON.stringify({ key: 'a', page: '2' }));
    expect(readSurveyPage('a', storage)).toBeNull();
  });

  it('halaman awal tidak boleh melewati halaman pertama yang belum lengkap', () => {
    expect(resolveStartPage(null, 2)).toBe(2);
    expect(resolveStartPage(1, 4)).toBe(1); // kembali ke halaman sebelumnya tetap boleh
    expect(resolveStartPage(7, 4)).toBe(4);
    expect(resolveStartPage(-1, 4)).toBe(4);
  });
});
