import { describe, expect, it } from 'vitest';

import { basisText } from './profile-text.js';

const profile = (codes, consistency, counts, topCodes, answered = 10) => ({
  type: { kind: codes.length > 1 ? 'MIXED' : 'SINGLE', codes },
  consistency,
  choicePattern: { counts, topCodes, answered },
});

describe('basisText', () => {
  it('searah: menyebut jumlah soal pilihan', () => {
    expect(basisText(profile(['W'], 'KONSISTEN', { W: 4 }, ['W']))).toBe(
      'Dasar penilaian: soal skala dan soal pilihan ganda menunjukkan tipe yang sama (4 dari 10 soal pilihan).',
    );
  });

  it('searah tetapi seri dengan tipe lain: tipe lain disebut', () => {
    expect(basisText(profile(['W'], 'KONSISTEN', { W: 4, K: 4 }, ['K', 'W']))).toBe(
      'Dasar penilaian: soal skala dan soal pilihan ganda menunjukkan tipe yang sama (4 dari 10 soal pilihan, sama banyak dengan Pencari kualitas dan kebutuhan).',
    );
  });

  it('tidak searah: menyebut tipe dari soal pilihan', () => {
    expect(basisText(profile(['W'], 'CAMPURAN', { H: 5 }, ['H'], 9))).toBe(
      'Dasar penilaian: soal pilihan ganda mengarah ke tipe lain dari soal skala, yaitu Pemburu harga (5 dari 9 soal pilihan).',
    );
  });

  it('tipe campuran: skor hampir sama; pilihan yang lain tetap disebut', () => {
    expect(basisText(profile(['W', 'K'], 'KONSISTEN', { W: 4 }, ['W']))).toBe(
      'Dasar penilaian: skor kedua tipe ini hampir sama.',
    );
    expect(basisText(profile(['W', 'K'], 'CAMPURAN', { I: 3 }, ['I']))).toBe(
      'Dasar penilaian: skor kedua tipe ini hampir sama. Soal pilihan ganda mengarah ke Pembeli impulsif (3 dari 10 soal pilihan).',
    );
  });

  it('belum menjawab soal pilihan: hanya soal skala', () => {
    expect(basisText(profile(['W'], null, {}, [], 0))).toBe('Dasar penilaian: soal skala.');
  });
});
