import { describe, expect, it } from 'vitest';

import {
  choiceError,
  emptyQuestionForm,
  formFromQuestion,
  moveItem,
  questionPayload,
  removeOption,
} from './question-form.js';

describe('questionPayload', () => {
  it('kode hanya dikirim saat membuat; expectedValue null bila bukan attention check', () => {
    const form = { ...emptyQuestionForm(3), code: ' Q11 ', text: ' Teks ', expectedValue: '4' };
    expect(questionPayload(form, { editing: false })).toEqual({
      code: 'Q11',
      type: 'LIKERT',
      section: null,
      text: 'Teks',
      order: 3,
      isReverseCoded: false,
      isAttentionCheck: false,
      expectedValue: null,
      isActive: true,
      imageAlt: null,
      labels: { 1: 'Sangat tidak setuju', 6: 'Sangat setuju' },
    });
    const edit = questionPayload(
      { ...form, isAttentionCheck: true, label6: ' ' },
      { editing: true },
    );
    expect(edit.code).toBeUndefined();
    expect(edit.expectedValue).toBe(4);
    expect(edit.labels).toEqual({ 1: 'Sangat tidak setuju' });
  });

  it('teks alternatif gambar dimuat ulang dan dikirim ter-trim (kosong = null)', () => {
    const form = formFromQuestion({
      code: 'V03_1',
      text: 'T',
      order: 1,
      isActive: true,
      imageUrl: '/uploads/ab.png',
      imageAlt: 'Foto rak',
    });
    expect(form.imageAlt).toBe('Foto rak');
    expect(
      questionPayload({ ...form, imageAlt: '  Foto rak diskon ' }, { editing: true }).imageAlt,
    ).toBe('Foto rak diskon');
    expect(questionPayload({ ...form, imageAlt: '   ' }, { editing: true }).imageAlt).toBeNull();
  });

  it('edit soal Likert berlabel 1–6 tidak menghapus label 2–5', () => {
    const labels = { 1: 'STS', 2: 'TS', 3: 'ATS', 4: 'AS', 5: 'S', 6: 'SS' };
    const form = formFromQuestion({ code: 'V15_1', text: 'T', order: 4, labels, isActive: true });
    expect(questionPayload(form, { editing: true }).labels).toEqual(labels);
  });

  it('pilihan ganda: opsi + opsi lain, tanpa label dan penanda Likert', () => {
    const form = {
      ...emptyQuestionForm(1),
      code: 'V01_1',
      type: 'CHOICE',
      section: ' Bagian A ',
      text: 'Pilih',
      isReverseCoded: true,
      options: [' Harga ', 'Ulasan', 'Lainnya'],
      otherOption: '3',
    };
    const payload = questionPayload(form, { editing: false });
    expect(payload).toMatchObject({
      type: 'CHOICE',
      section: 'Bagian A',
      options: ['Harga', 'Ulasan', 'Lainnya'],
      otherOption: 3,
      isReverseCoded: false,
      isAttentionCheck: false,
    });
    expect(payload.labels).toBeUndefined();
  });

  it('formFromQuestion memuat ulang opsi soal pilihan', () => {
    const form = formFromQuestion({
      code: 'V01_1',
      type: 'CHOICE',
      section: 'Bagian A',
      text: 'T',
      order: 1,
      options: ['a', 'b'],
      otherOption: 2,
      isActive: true,
    });
    expect(form).toMatchObject({ type: 'CHOICE', options: ['a', 'b'], otherOption: '2' });
  });
});

describe('opsi pilihan ganda', () => {
  it('choiceError: minimal 2 opsi dan tidak boleh ada opsi kosong', () => {
    const form = { ...emptyQuestionForm(1), type: 'CHOICE' };
    expect(choiceError({ ...form, options: ['a', ''] })).toBe('Isi minimal 2 opsi jawaban.');
    expect(choiceError({ ...form, options: ['a', ' ', 'c'] })).toBe(
      'Hapus opsi yang masih kosong.',
    );
    expect(choiceError({ ...form, options: ['a', 'b'] })).toBeNull();
    expect(choiceError(emptyQuestionForm(1))).toBeNull();
  });

  it('removeOption menggeser atau mengosongkan nomor opsi lain', () => {
    const form = { options: ['a', 'b', 'c', 'd'], otherOption: '4' };
    removeOption(form, 1);
    expect(form).toEqual({ options: ['a', 'c', 'd'], otherOption: '3' });
    removeOption(form, 2);
    expect(form).toEqual({ options: ['a', 'c'], otherOption: '' });
    removeOption(form, 0);
    expect(form.options).toEqual(['a', 'c']); // minimal 2 opsi
  });
});

describe('moveItem', () => {
  it('memindahkan dan menomori ulang', () => {
    const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(moveItem(list, 2, 0)).toEqual([
      { id: 'c', order: 1 },
      { id: 'a', order: 2 },
      { id: 'b', order: 3 },
    ]);
  });
});
