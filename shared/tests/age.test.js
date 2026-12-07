import { describe, expect, it } from 'vitest';

import { calculateAge, isAllowedAge } from '../src/age.js';
import { MAX_AGE, MIN_AGE } from '../src/constants.js';

describe('calculateAge', () => {
  const referenceNow = new Date('2026-06-15T12:00:00Z');

  it('menghitung usia dasar dengan benar', () => {
    // Lahir 15 Juni 2000 pada 15 Juni 2026 -> tepat 26 tahun
    const dob = new Date('2000-06-15T00:00:00Z');
    expect(calculateAge(dob, referenceNow)).toBe(26);
  });

  it('belum ulang tahun tahun ini (ulang tahun besok)', () => {
    // Lahir 16 Juni 2000 pada 15 Juni 2026 -> belum ulang tahun, baru 25 tahun
    const dob = new Date('2000-06-16T00:00:00Z');
    expect(calculateAge(dob, referenceNow)).toBe(25);
  });

  it('sudah ulang tahun tahun ini (ulang tahun kemarin)', () => {
    // Lahir 14 Juni 2000 pada 15 Juni 2026 -> sudah 26 tahun
    const dob = new Date('2000-06-14T00:00:00Z');
    expect(calculateAge(dob, referenceNow)).toBe(26);
  });

  it('ulang tahun hari ini menurut Asia/Jakarta walau UTC masih kemarin', () => {
    // 14 Juni 2026 18:00 UTC = 15 Juni 2026 01:00 WIB
    const dob = new Date('2000-06-15T00:00:00Z');
    expect(calculateAge(dob, new Date('2026-06-14T18:00:00Z'))).toBe(26);
    // 14 Juni 2026 16:00 UTC = 14 Juni 23:00 WIB -> belum ulang tahun
    expect(calculateAge(dob, new Date('2026-06-14T16:00:00Z'))).toBe(25);
  });

  it('menangani kelahiran 29 Februari (tahun kabisat)', () => {
    const dob = new Date('2000-02-29T00:00:00Z');
    // Pada 28 Feb 2025 (hari sebelum ultah di tahun non-kabisat) -> belum 25
    expect(calculateAge(dob, new Date('2025-02-28T12:00:00Z'))).toBe(24);
    // Pada 1 Mar 2025 -> sudah 25
    expect(calculateAge(dob, new Date('2025-03-01T12:00:00Z'))).toBe(25);
  });

  it('menolak tanggal tidak valid', () => {
    expect(() => calculateAge(new Date('invalid'))).toThrow(RangeError);
  });
});

describe('isAllowedAge', () => {
  it('menerima rentang usia valid (MIN_AGE sampai MAX_AGE)', () => {
    expect(isAllowedAge(MIN_AGE)).toBe(true);
    expect(isAllowedAge(25)).toBe(true);
    expect(isAllowedAge(MAX_AGE)).toBe(true);
  });

  it('menolak usia di luar rentang', () => {
    expect(isAllowedAge(MIN_AGE - 1)).toBe(false);
    expect(isAllowedAge(MAX_AGE + 1)).toBe(false);
    expect(isAllowedAge(20.5)).toBe(false);
  });
});
