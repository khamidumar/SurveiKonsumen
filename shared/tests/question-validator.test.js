import { describe, expect, it } from 'vitest';

import { questionContentChanged } from '../src/question-version.js';
import { questionCreateSchema, questionUpdateSchema } from '../src/validators/question.js';
import { validateQuestionImportRow } from '../src/validators/question-import.js';
import { answerValueSchema } from '../src/validators/survey.js';

const LIKERT = {
  code: 'Q01',
  text: 'Saya membandingkan harga.',
  order: 1,
  isActive: true,
  isReverseCoded: false,
  isAttentionCheck: false,
  expectedValue: null,
};
const CHOICE = {
  ...LIKERT,
  code: 'V01_1',
  type: 'CHOICE',
  section: 'Bagian A',
  options: ['Harga', 'Ulasan', 'Lainnya'],
  otherOption: 3,
};

describe('questionCreateSchema / questionUpdateSchema', () => {
  it('default jenis LIKERT; bagian kosong → null', () => {
    const data = questionCreateSchema.parse({ ...LIKERT, section: '  ' });
    expect(data).toMatchObject({ type: 'LIKERT', section: null });
  });

  it('pilihan ganda sah: 2–6 opsi, opsi lain ≤ jumlah opsi', () => {
    expect(questionCreateSchema.safeParse(CHOICE).success).toBe(true);
    expect(questionCreateSchema.safeParse({ ...CHOICE, otherOption: null }).success).toBe(true);
  });

  it.each([
    ['pilihan tanpa opsi', { options: null }],
    ['opsi kurang dari 2', { options: ['Satu'] }],
    ['opsi lebih dari 6', { options: ['1', '2', '3', '4', '5', '6', '7'] }],
    ['opsi lain di luar jumlah opsi', { otherOption: 4 }],
    ['opsi kosong', { options: ['Satu', '  '] }],
    ['attention check pada pilihan', { isAttentionCheck: true, expectedValue: 2 }],
    ['reverse-coded pada pilihan', { isReverseCoded: true }],
  ])('menolak %s', (_, patch) => {
    expect(questionCreateSchema.safeParse({ ...CHOICE, ...patch }).success).toBe(false);
  });

  it('Likert tidak boleh membawa opsi atau opsi lain', () => {
    expect(
      questionUpdateSchema.safeParse({ ...LIKERT, code: undefined, options: ['a', 'b'] }).success,
    ).toBe(false);
    expect(
      questionUpdateSchema.safeParse({ ...LIKERT, code: undefined, otherOption: 1 }).success,
    ).toBe(false);
  });
});

describe('answerValueSchema', () => {
  it('nilai 1–6 + isian lain opsional (trim, kosong → null, maks 200)', () => {
    expect(answerValueSchema.parse({ value: 6, otherText: '  Cicilan ' })).toEqual({
      value: 6,
      otherText: 'Cicilan',
    });
    expect(answerValueSchema.parse({ value: 2, otherText: '' })).toEqual({
      value: 2,
      otherText: null,
    });
    expect(answerValueSchema.safeParse({ value: 7 }).success).toBe(false);
    expect(answerValueSchema.safeParse({ value: 6, otherText: 'a'.repeat(201) }).success).toBe(
      false,
    );
    expect(answerValueSchema.safeParse({ value: 1, extra: true }).success).toBe(false);
  });
});

describe('questionContentChanged (aturan versi FR-A-12)', () => {
  const base = { text: 'T', type: 'CHOICE', options: ['a', 'b'], otherOption: 2 };
  it('berubah bila teks, jenis, opsi, atau opsi lain berbeda', () => {
    expect(questionContentChanged(base, { ...base })).toBe(false);
    expect(questionContentChanged(base, { ...base, text: 'U' })).toBe(true);
    expect(
      questionContentChanged(base, { ...base, type: 'LIKERT', options: null, otherOption: null }),
    ).toBe(true);
    expect(questionContentChanged(base, { ...base, options: ['a', 'c'] })).toBe(true);
    expect(questionContentChanged(base, { ...base, otherOption: null })).toBe(true);
  });
  it('soal lama tanpa kolom jenis dianggap Likert', () => {
    expect(
      questionContentChanged({ text: 'T' }, { text: 'T', type: 'LIKERT', options: null }),
    ).toBe(false);
  });
});

describe('validateQuestionImportRow: jenis, bagian, opsi', () => {
  const row = (extra) => ({ teks_soal: 'Soal', ...extra });

  it('tanpa kolom jenis = Likert (kompatibel template lama)', () => {
    const res = validateQuestionImportRow(row({ label_1: 'STS' }));
    expect(res.data).toMatchObject({
      type: 'LIKERT',
      section: null,
      options: null,
      labels: { 1: 'STS' },
    });
  });

  it('pilihan: opsi berurutan + huruf opsi lain, label Likert diabaikan', () => {
    const res = validateQuestionImportRow(
      row({
        jenis: 'Pilihan',
        bagian: 'Bagian A',
        opsi_a: 'Satu',
        opsi_b: 'Dua',
        opsi_c: 'Lainnya',
        opsi_lain: 'c',
        label_1: 'x',
      }),
    );
    expect(res).toEqual({
      ok: true,
      data: expect.objectContaining({
        type: 'CHOICE',
        section: 'Bagian A',
        options: ['Satu', 'Dua', 'Lainnya'],
        otherOption: 3,
        labels: null,
      }),
    });
  });

  it.each([
    ['jenis asing', { jenis: 'esai' }, /jenis/],
    ['pilihan dengan 1 opsi', { jenis: 'pilihan', opsi_a: 'Satu' }, /minimal 2/],
    ['opsi bercelah', { jenis: 'pilihan', opsi_a: 'Satu', opsi_c: 'Tiga' }, /berurutan/],
    [
      'opsi lain tidak terisi',
      { jenis: 'pilihan', opsi_a: '1', opsi_b: '2', opsi_lain: 'D' },
      /opsi_lain/,
    ],
    ['opsi pada likert', { opsi_a: 'Satu' }, /hanya untuk jenis pilihan/],
    [
      'attention check pada pilihan',
      { jenis: 'pilihan', opsi_a: '1', opsi_b: '2', attention_check: 'ya', nilai_diharapkan: '1' },
      /hanya untuk soal likert/,
    ],
  ])('menolak %s', (_, extra, message) => {
    const res = validateQuestionImportRow(row(extra));
    expect(res.ok).toBe(false);
    expect(res.messages.join(' ')).toMatch(message);
  });
});
