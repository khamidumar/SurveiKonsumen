import { describe, expect, it } from 'vitest';

import {
  GENDER_LABEL,
  GENDER_VALUES,
  INCOME_RANGE_LABEL,
  INCOME_RANGE_VALUES,
  PAYLATER_LABEL,
  PAYLATER_VALUES,
} from '../src/constants.js';
import { registrationSchema } from '../src/validators/respondent.js';

const valid = {
  nama: 'Budi Santoso',
  tanggalLahir: '1995-06-15',
  gender: 'PEREMPUAN',
  pendapatan: '3_5JT',
  paylater: 'SESEKALI',
};

const fieldErrors = (input) => {
  const result = registrationSchema.safeParse(input);
  expect(result.success).toBe(false);
  return result.error.flatten().fieldErrors;
};

describe('registrationSchema (data diri v2)', () => {
  it('menerima keenam kode pendapatan dan keenam kode PayLater', () => {
    for (const pendapatan of INCOME_RANGE_VALUES) {
      expect(registrationSchema.safeParse({ ...valid, pendapatan }).success, pendapatan).toBe(true);
    }
    for (const paylater of PAYLATER_VALUES) {
      expect(registrationSchema.safeParse({ ...valid, paylater }).success, paylater).toBe(true);
    }
  });

  it('opsi berjumlah enam dan setiap kode punya label', () => {
    expect(INCOME_RANGE_VALUES).toHaveLength(6);
    expect(PAYLATER_VALUES).toHaveLength(6);
    for (const v of INCOME_RANGE_VALUES) expect(INCOME_RANGE_LABEL[v]).toBeTruthy();
    for (const v of PAYLATER_VALUES) expect(PAYLATER_LABEL[v]).toBeTruthy();
  });

  it('pendapatan/paylater kosong, hilang, atau asing ditolak dengan pesan ramah', () => {
    expect(fieldErrors({ ...valid, pendapatan: '' }).pendapatan).toEqual([
      'Pilih rentang pendapatan.',
    ]);
    const noPaylater = { ...valid, paylater: undefined };
    expect(fieldErrors(noPaylater).paylater).toEqual(['Pilih salah satu jawaban PayLater.']);
    expect(fieldErrors({ ...valid, pendapatan: '3_5jt' }).pendapatan).toBeDefined();
    expect(fieldErrors({ ...valid, paylater: 'A' }).paylater).toBeDefined();
  });

  it('menerima kedua kode jenis kelamin dan setiap kode punya label', () => {
    expect(GENDER_VALUES).toEqual(['LAKI_LAKI', 'PEREMPUAN']);
    for (const gender of GENDER_VALUES) {
      expect(GENDER_LABEL[gender]).toBeTruthy();
      expect(registrationSchema.safeParse({ ...valid, gender }).success, gender).toBe(true);
    }
  });

  it('gender kosong, hilang, atau asing ditolak dengan pesan ramah', () => {
    expect(fieldErrors({ ...valid, gender: '' }).gender).toEqual(['Pilih jenis kelamin.']);
    expect(fieldErrors({ ...valid, gender: undefined }).gender).toEqual(['Pilih jenis kelamin.']);
    expect(fieldErrors({ ...valid, gender: 'laki_laki' }).gender).toBeDefined();
    expect(fieldErrors({ ...valid, gender: 'LAINNYA' }).gender).toBeDefined();
  });

  it('field tak dikenal tetap ditolak (skema strict)', () => {
    const result = registrationSchema.safeParse({ ...valid, agama: 'X' });
    expect(result.success).toBe(false);
    expect(result.error.issues[0].code).toBe('unrecognized_keys');
  });

  it('nama berangka dan tanggal lahir masa depan ditolak', () => {
    expect(fieldErrors({ ...valid, nama: 'Budi 2' }).nama).toBeDefined();
    expect(fieldErrors({ ...valid, tanggalLahir: '2999-01-01' }).tanggalLahir).toEqual([
      'Tanggal lahir tidak boleh di masa depan.',
    ]);
  });
});

describe('registrationSchema: regresi input', () => {
  it('nama dengan apostrof keyboard HP (U+2019) diterima', () => {
    expect(registrationSchema.safeParse({ ...valid, nama: 'Ni\u2019mah' }).success).toBe(true);
  });

  it.each(['2000-02-31', '2001-02-29', '2000-04-31', '2000-13-01'])(
    'tanggal yang tidak ada di kalender (%s) ditolak',
    (tanggalLahir) => {
      expect(fieldErrors({ ...valid, tanggalLahir }).tanggalLahir).toEqual([
        'Tanggal lahir tidak valid.',
      ]);
    },
  );

  it('29 Februari di tahun kabisat diterima', () => {
    expect(registrationSchema.safeParse({ ...valid, tanggalLahir: '2000-02-29' }).success).toBe(
      true,
    );
  });
});
