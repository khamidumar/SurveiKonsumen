import { describe, expect, it } from 'vitest';

import {
  buildPages,
  firstIncompleteOnPage,
  firstIncompletePageIndex,
  isAnswerComplete,
  isOtherSelected,
} from '../src/survey-pages.js';

const q = (id, section = null, extra = {}) => ({ id, type: 'LIKERT', section, ...extra });
const range = (n, section, prefix = section ?? 'x') =>
  Array.from({ length: n }, (_, i) => q(`${prefix}${i + 1}`, section));
const sizes = (pages) => pages.map((p) => p.questionIds.length);

describe('buildPages', () => {
  it('SECTION: satu bagian satu halaman; bagian 15 soal dengan N=10 dipecah 8 + 7', () => {
    const questions = [...range(12, 'A'), ...range(9, 'B'), ...range(15, 'C')];
    expect(sizes(buildPages(questions, { mode: 'SECTION', perPage: 10 }))).toEqual([6, 6, 9, 8, 7]);
  });

  it('SECTION: bagian ≤ N tidak dipecah; urutan soal dipertahankan', () => {
    const questions = [...range(3, 'A'), ...range(2, 'B')];
    const pages = buildPages(questions, { mode: 'SECTION', perPage: 5 });
    expect(pages).toEqual([
      { index: 0, questionIds: ['A1', 'A2', 'A3'] },
      { index: 1, questionIds: ['B1', 'B2'] },
    ]);
  });

  it('SECTION: pemecahan rata untuk berbagai N', () => {
    expect(sizes(buildPages(range(12, 'A'), { perPage: 5 }))).toEqual([4, 4, 4]);
    expect(sizes(buildPages(range(11, 'A'), { perPage: 5 }))).toEqual([4, 4, 3]);
    expect(sizes(buildPages(range(16, 'A'), { perPage: 15 }))).toEqual([8, 8]);
  });

  it('SECTION: soal tanpa bagian dikelompokkan berurutan', () => {
    const questions = [...range(2, null, 'n'), ...range(2, 'A'), ...range(1, null, 'm')];
    expect(sizes(buildPages(questions, { perPage: 10 }))).toEqual([2, 2, 1]);
  });

  it('FIXED: potong per N tanpa melihat bagian', () => {
    const questions = [...range(12, 'A'), ...range(9, 'B')];
    expect(sizes(buildPages(questions, { mode: 'FIXED', perPage: 10 }))).toEqual([10, 10, 1]);
  });

  it('daftar kosong → tanpa halaman; perPage tidak valid → bawaan 10', () => {
    expect(buildPages([], { perPage: 5 })).toEqual([]);
    expect(sizes(buildPages(range(12, 'A'), { mode: 'FIXED', perPage: 0 }))).toEqual([10, 2]);
  });

  it('instrumen 60 soal (A12 B9 C15 D12 E3 F9), N=10 → 9 halaman', () => {
    const questions = [
      ...range(12, 'A'),
      ...range(9, 'B'),
      ...range(15, 'C'),
      ...range(12, 'D'),
      ...range(3, 'E'),
      ...range(9, 'F'),
    ];
    const pages = buildPages(questions, { perPage: 10 });
    expect(sizes(pages)).toEqual([6, 6, 9, 8, 7, 6, 6, 3, 9]);
    expect(pages.flatMap((p) => p.questionIds)).toEqual(questions.map((x) => x.id));
  });
});

describe('kelengkapan jawaban', () => {
  const likert = q('L1');
  const choice = q('C1', null, { type: 'CHOICE', otherOption: 6 });
  const choiceNoOther = q('C2', null, { type: 'CHOICE', otherOption: null });

  it('Likert lengkap bila ada nilai', () => {
    expect(isAnswerComplete(likert, undefined)).toBe(false);
    expect(isAnswerComplete(likert, { value: 3 })).toBe(true);
  });

  it('pilihan "lain" wajib teks (bukan spasi); opsi biasa cukup nilai', () => {
    expect(isOtherSelected(choice, { value: 6 })).toBe(true);
    expect(isAnswerComplete(choice, { value: 6, otherText: null })).toBe(false);
    expect(isAnswerComplete(choice, { value: 6, otherText: '   ' })).toBe(false);
    expect(isAnswerComplete(choice, { value: 6, otherText: 'Lewat teman' })).toBe(true);
    expect(isAnswerComplete(choice, { value: 2, otherText: null })).toBe(true);
    expect(isOtherSelected(choiceNoOther, { value: 6 })).toBe(false);
    expect(isAnswerComplete(choiceNoOther, { value: 6 })).toBe(true);
  });

  it('firstIncompleteOnPage & firstIncompletePageIndex', () => {
    const questions = [likert, choice, q('L2')];
    const byId = new Map(questions.map((x) => [x.id, x]));
    const pages = [
      { index: 0, questionIds: ['L1', 'C1'] },
      { index: 1, questionIds: ['L2'] },
    ];
    const answers = { L1: { value: 2 }, C1: { value: 6, otherText: '' } };
    expect(firstIncompleteOnPage(pages[0], byId, answers)).toBe('C1');
    expect(firstIncompletePageIndex(pages, byId, answers)).toBe(0);
    answers.C1.otherText = 'Isi';
    expect(firstIncompleteOnPage(pages[0], byId, answers)).toBeNull();
    expect(firstIncompletePageIndex(pages, byId, answers)).toBe(1);
    answers.L2 = { value: 5 };
    expect(firstIncompletePageIndex(pages, byId, answers)).toBe(1);
  });
});
