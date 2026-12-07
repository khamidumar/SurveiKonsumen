import { describe, expect, it } from 'vitest';

import { formatRupiah, isRupiah } from '../src/money.js';

describe('formatRupiah', () => {
  it('memformat nol', () => {
    expect(formatRupiah(0)).toBe('Rp 0');
  });

  it('memakai pemisah ribuan titik', () => {
    expect(formatRupiah(1_250_000)).toBe('Rp 1.250.000');
    expect(formatRupiah(500_000)).toBe('Rp 500.000');
    expect(formatRupiah(999)).toBe('Rp 999');
    expect(formatRupiah(1_000)).toBe('Rp 1.000');
  });

  it('mendukung nilai negatif dengan tanda minus di depan', () => {
    expect(formatRupiah(-1_250_000)).toBe('-Rp 1.250.000');
  });

  it('menolak nilai bukan integer', () => {
    expect(() => formatRupiah(1_250_000.5)).toThrow(RangeError);
    expect(() => formatRupiah(Number.NaN)).toThrow(RangeError);
    expect(() => formatRupiah(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe('isRupiah', () => {
  it('menerima integer non-negatif', () => {
    expect(isRupiah(0)).toBe(true);
    expect(isRupiah(500_000)).toBe(true);
  });

  it('menolak desimal, negatif, dan bukan angka', () => {
    expect(isRupiah(-1)).toBe(false);
    expect(isRupiah(1.5)).toBe(false);
    expect(isRupiah('500000')).toBe(false);
    expect(isRupiah(Number.MAX_SAFE_INTEGER + 1)).toBe(false);
  });
});
