import { describe, expect, it } from 'vitest';

import { mulberry32, seedFromString, shuffleWithSeed } from '../../lib/prng.js';

describe('mulberry32', () => {
  it('seed sama → urutan sama; nilai di [0, 1)', () => {
    const a = mulberry32(12345);
    const b = mulberry32(12345);
    const seqA = Array.from({ length: 100 }, () => a());
    expect(seqA).toEqual(Array.from({ length: 100 }, () => b()));
    expect(seqA.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it('nilai referensi tetap (mengunci implementasi)', () => {
    const rng = mulberry32(42);
    expect([rng(), rng(), rng()].map((v) => v.toFixed(10))).toEqual([
      '0.6011037519',
      '0.4482905590',
      '0.8524657935',
    ]);
  });

  it('seed berbeda → urutan berbeda; seed bukan angka → RangeError', () => {
    expect(mulberry32(111)()).not.toEqual(mulberry32(222)());
    expect(() => mulberry32(Number.NaN)).toThrow(RangeError);
  });
});

describe('shuffleWithSeed', () => {
  it('deterministik, permutasi lengkap, tidak mengubah array asli', () => {
    const original = ['a', 'b', 'c', 'd', 'e'];
    const s1 = shuffleWithSeed(original, 42);
    expect(shuffleWithSeed(original, 42)).toEqual(s1);
    expect(original).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect([...s1].sort()).toEqual(original);
  });
});

describe('seedFromString', () => {
  it('konsisten dan berbeda untuk string berbeda', () => {
    expect(seedFromString('R-00001')).toBe(seedFromString('R-00001'));
    expect(seedFromString('R-00001')).not.toBe(seedFromString('R-00002'));
  });
});
