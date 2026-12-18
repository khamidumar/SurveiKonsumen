import { describe, expect, it } from 'vitest';

import {
  DRAFT_KEY,
  isRegistrationComplete,
  missingRegistrationFields,
  readDraft,
  validateRegistration,
  writeDraft,
} from './registration-draft.js';

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v);
    },
    removeItem: (k) => delete data[k],
    data,
  };
}

const VALID = {
  nama: 'Siti Aminah',
  tanggalLahir: '2000-01-01',
  gender: 'PEREMPUAN',
  pendapatan: '3_5JT',
  paylater: 'SESEKALI',
};

describe('draft registrasi v2', () => {
  it('menyimpan hanya isian form (tanpa token) di kunci v2', () => {
    const s = memoryStorage();
    writeDraft({ ...VALID, token: 'x' }, s);
    expect(DRAFT_KEY).toBe('survei.registrationDraft.v2');
    expect(JSON.parse(s.data[DRAFT_KEY])).toEqual(VALID);
  });

  it('nilai rusak diabaikan per field; JSON rusak -> null', () => {
    const s = memoryStorage({
      [DRAFT_KEY]: JSON.stringify({ nama: 5, pendapatan: 'X', paylater: 'SESEKALI', gender: 'P' }),
    });
    expect(readDraft(s)).toEqual({
      nama: '',
      tanggalLahir: '',
      gender: '',
      pendapatan: '',
      paylater: 'SESEKALI',
    });
    expect(readDraft(memoryStorage({ [DRAFT_KEY]: '{rusak' }))).toBeNull();
    expect(readDraft(memoryStorage())).toBeNull();
  });

  it('draft v2 lama tanpa gender tetap terbaca dengan gender kosong', () => {
    const s = memoryStorage({
      [DRAFT_KEY]: JSON.stringify({ nama: 'Siti', pendapatan: '3_5JT', paylater: 'SESEKALI' }),
    });
    expect(readDraft(s)).toMatchObject({ nama: 'Siti', gender: '', pendapatan: '3_5JT' });
  });

  it('draft v1 (kunci lama) tidak dibaca', () => {
    const s = memoryStorage({
      'survei.registrationDraft.v1': JSON.stringify({ nama: 'Lama', gender: 'PEREMPUAN' }),
    });
    expect(readDraft(s)).toBeNull();
  });
});

describe('validasi registrasi klien', () => {
  const now = new Date('2026-06-15T00:00:00Z');
  it('menandai semua field kosong sesuai urutan form', () => {
    expect(
      Object.keys(
        validateRegistration(
          { nama: '', tanggalLahir: '', gender: '', pendapatan: '', paylater: '' },
          now,
        ),
      ),
    ).toEqual(['nama', 'tanggalLahir', 'gender', 'pendapatan', 'paylater']);
  });
  it('menolak tanggal masa depan dan usia di luar batas', () => {
    expect(validateRegistration({ ...VALID, tanggalLahir: '2027-01-01' }, now).tanggalLahir).toBe(
      'Tanggal lahir tidak boleh di masa depan.',
    );
    expect(validateRegistration({ ...VALID, tanggalLahir: '2020-01-01' }, now).tanggalLahir).toBe(
      'Usia tidak memenuhi syarat (10–100 tahun).',
    );
  });
  it('menolak nama berangka dan kode pilihan asing', () => {
    const errors = validateRegistration(
      { ...VALID, nama: 'Budi 2', gender: 'LAINNYA', pendapatan: 'LAINNYA', paylater: 'YA' },
      now,
    );
    expect(Object.keys(errors)).toEqual(['nama', 'gender', 'pendapatan', 'paylater']);
  });
  it('tombol aktif bila semua field terisi; validasi rinci terpisah', () => {
    expect(validateRegistration(VALID, now)).toEqual({});
    expect(isRegistrationComplete(VALID)).toBe(true);
    expect(isRegistrationComplete({ ...VALID, nama: 'A' })).toBe(false);
    expect(isRegistrationComplete({ ...VALID, paylater: '' })).toBe(false);
    expect(isRegistrationComplete({ ...VALID, gender: '' })).toBe(false);
    expect(isRegistrationComplete({ ...VALID, nama: 'Budi 2' })).toBe(true);
  });
});

describe('missingRegistrationFields', () => {
  it('menyebut field yang belum terisi sesuai urutan form', () => {
    expect(missingRegistrationFields(VALID)).toEqual([]);
    expect(missingRegistrationFields({ ...VALID, nama: ' A ', paylater: '' })).toEqual([
      'nama',
      'paylater',
    ]);
    expect(missingRegistrationFields({ ...VALID, tanggalLahir: '', gender: '' })).toEqual([
      'tanggalLahir',
      'gender',
    ]);
  });
});

describe('validateRegistration: regresi input', () => {
  it('nama dengan apostrof keyboard HP (U+2019) diterima', () => {
    expect(validateRegistration({ ...VALID, nama: 'Ni\u2019mah' }).nama).toBeUndefined();
  });

  it('tanggal yang tidak ada di kalender ditolak', () => {
    expect(validateRegistration({ ...VALID, tanggalLahir: '2000-02-31' }).tanggalLahir).toBe(
      'Tanggal lahir tidak valid.',
    );
  });
});
