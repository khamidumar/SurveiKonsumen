import { describe, expect, it } from 'vitest';

import {
  DRAFT_KEY,
  isRegistrationComplete,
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

describe('draft registrasi', () => {
  it('menyimpan hanya nama, tanggal lahir, gender', () => {
    const s = memoryStorage();
    writeDraft({ nama: 'Siti', tanggalLahir: '2000-01-01', gender: 'PEREMPUAN', token: 'x' }, s);
    expect(JSON.parse(s.data[DRAFT_KEY])).toEqual({
      nama: 'Siti',
      tanggalLahir: '2000-01-01',
      gender: 'PEREMPUAN',
    });
  });

  it('nilai rusak diabaikan per field; JSON rusak -> null', () => {
    const s = memoryStorage({ [DRAFT_KEY]: JSON.stringify({ nama: 5, gender: 'X' }) });
    expect(readDraft(s)).toEqual({ nama: '', tanggalLahir: '', gender: '' });
    expect(readDraft(memoryStorage({ [DRAFT_KEY]: '{rusak' }))).toBeNull();
    expect(readDraft(memoryStorage())).toBeNull();
  });
});

describe('validasi registrasi klien', () => {
  const now = new Date('2026-06-15T00:00:00Z');
  it('menandai semua field kosong', () => {
    expect(
      Object.keys(validateRegistration({ nama: '', tanggalLahir: '', gender: '' }, now)),
    ).toEqual(['nama', 'tanggalLahir', 'gender']);
  });
  it('menolak tanggal masa depan', () => {
    expect(
      validateRegistration({ nama: 'Ana', tanggalLahir: '2027-01-01', gender: 'PEREMPUAN' }, now)
        .tanggalLahir,
    ).toBe('Tanggal lahir tidak boleh di masa depan.');
  });
  it('lengkap bila nama ≥ 2, tanggal dan gender terisi', () => {
    expect(
      isRegistrationComplete({ nama: 'A', tanggalLahir: '2000-01-01', gender: 'PEREMPUAN' }),
    ).toBe(false);
    expect(
      isRegistrationComplete({ nama: 'Ana', tanggalLahir: '2000-01-01', gender: 'PEREMPUAN' }),
    ).toBe(true);
  });
});
