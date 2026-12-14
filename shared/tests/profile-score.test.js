import { describe, expect, it } from 'vitest';

import {
  AGE_BANDS,
  CHOICE_TAGS,
  PRIORITY_QUESTIONS,
  TENDENCY_CODES,
  TENDENCY_VARIABLES,
  VARIABLES,
} from '../src/profile/config.js';
import { ageBand, levelOf, scoreRespondent, tendencyExtremes } from '../src/profile/score.js';

const variable = (code) => VARIABLES.find((v) => v.code === code);

/** Jawaban Likert untuk daftar variabel: kedua butir diberi nilai yang sama. */
function likertAnswers(values) {
  return Object.entries(values).flatMap(([code, value]) =>
    variable(code).likert.map((item) => ({ code: item, value })),
  );
}

/** Semua 12 variabel penyusun enam kecenderungan diberi nilai dasar, lalu ditimpa. */
function baseline(overrides = {}) {
  const codes = [...new Set(Object.values(TENDENCY_VARIABLES).flat())];
  const base = Object.fromEntries(codes.map((c) => [c, 3]));
  return likertAnswers({ ...base, ...overrides });
}

describe('konfigurasi', () => {
  it('20 variabel, 1 pilihan tiap variabel, butir Likert 2 kecuali V06 (3) dan V07 (1), kode unik', () => {
    expect(VARIABLES).toHaveLength(20);
    const items = VARIABLES.flatMap((v) => [...v.likert, v.choice]);
    expect(items).toHaveLength(60);
    expect(new Set(items).size).toBe(60);
    const expectedLikert = { V06: 3, V07: 1 };
    for (const v of VARIABLES) {
      expect(v.likert, v.code).toHaveLength(expectedLikert[v.code] ?? 2);
      // V07_1 dipindah ke V06 (kodenya tetap); selain itu awalan kode = kode variabel.
      const foreign = v.likert.filter((c) => !c.startsWith(`${v.code}_`));
      expect(foreign).toEqual(v.code === 'V06' ? ['V07_1'] : []);
      expect(v.choice.startsWith(`${v.code}_`)).toBe(true);
    }
  });

  it('tabel tag: 10 soal × 5 opsi, semua tag dikenal; soal prioritas tidak ber-tag', () => {
    expect(Object.keys(CHOICE_TAGS)).toHaveLength(10);
    for (const tags of Object.values(CHOICE_TAGS)) {
      expect(tags).toHaveLength(5);
      expect(tags.every((t) => TENDENCY_CODES.includes(t))).toBe(true);
    }
    expect(PRIORITY_QUESTIONS).toHaveLength(10);
    expect(PRIORITY_QUESTIONS.some((c) => c in CHOICE_TAGS)).toBe(false);
    const choiceCodes = VARIABLES.map((v) => v.choice).sort();
    expect([...Object.keys(CHOICE_TAGS), ...PRIORITY_QUESTIONS].sort()).toEqual(choiceCodes);
  });

  it('setiap variabel penyusun kecenderungan ada di daftar variabel', () => {
    const known = new Set(VARIABLES.map((v) => v.code));
    for (const codes of Object.values(TENDENCY_VARIABLES)) {
      expect(codes.every((c) => known.has(c))).toBe(true);
    }
  });
});

describe('skor variabel', () => {
  it('nilai 1 → 0 dan 6 → 100; rata-rata dua butir', () => {
    const res = scoreRespondent([
      { code: 'V14_2', value: 1 },
      { code: 'V14_3', value: 1 },
      { code: 'V15_1', value: 6 },
      { code: 'V15_3', value: 6 },
      { code: 'V02_2', value: 3 },
      { code: 'V02_3', value: 4 },
    ]);
    expect(res.variables.V14.score).toBe(0);
    expect(res.variables.V15.score).toBe(100);
    expect(res.variables.V02.score).toBe(50);
  });

  it('satu butir terisi tetap dihitung; tanpa butir → null', () => {
    const res = scoreRespondent([{ code: 'V14_2', value: 6 }]);
    expect(res.variables.V14).toEqual({ score: 100, answered: 1 });
    expect(res.variables.V15).toEqual({ score: null, answered: 0 });
  });

  it('nilai di luar 1-6, bukan bilangan bulat, atau kode asing diabaikan', () => {
    const res = scoreRespondent([
      { code: 'V14_2', value: 0 },
      { code: 'V14_3', value: 7 },
      { code: 'V15_1', value: 3.5 },
      { code: 'V15_3', value: '4' },
      { code: 'X99_1', value: 4 },
    ]);
    expect(res.variables.V14.score).toBeNull();
    expect(res.variables.V15.score).toBeNull();
  });

  it('butir yang ditandai reverse dibalik (7 − nilai) hanya untuk skor; butir lain tak berubah', () => {
    const res = scoreRespondent([
      { code: 'V14_2', value: 1, reversed: true },
      { code: 'V14_3', value: 2, reversed: true },
      { code: 'V15_1', value: 1, reversed: false },
      { code: 'V15_3', value: 1 },
    ]);
    // 7−1=6 dan 7−2=5 → rata-rata 5,5 → 90
    expect(res.variables.V14.score).toBe(90);
    expect(res.variables.V15.score).toBe(0);
    expect(res.likert.V14_2).toBe(6);
  });

  it('tanda reverse pada butir pilihan ganda diabaikan', () => {
    const res = scoreRespondent([{ code: 'V01_1', value: 1, reversed: true }]);
    expect(res.choicePattern.counts.H).toBe(1);
  });

  it('butir pilihan ganda tidak masuk skor variabel', () => {
    const res = scoreRespondent([{ code: 'V14_1', value: 5 }]);
    expect(res.variables.V14.score).toBeNull();
  });
});

describe('levelOf', () => {
  it('batas sepertiga skala', () => {
    expect(levelOf(0)).toBe('LOW');
    expect(levelOf(33.3)).toBe('LOW');
    expect(levelOf(100 / 3)).toBe('MID');
    expect(levelOf(50)).toBe('MID');
    expect(levelOf(66.6)).toBe('MID');
    expect(levelOf(200 / 3)).toBe('HIGH');
    expect(levelOf(100)).toBe('HIGH');
  });

  it('null tetap null; toleransi pembulatan desimal pada rata-rata tiga variabel', () => {
    expect(levelOf(null)).toBeNull();
    expect(levelOf((30 + 30 + 40) / 3)).toBe('MID');
  });
});

describe('kecenderungan', () => {
  it('rata-rata skor variabel penyusun, dibulatkan 1 desimal', () => {
    const res = scoreRespondent(baseline({ V10: 6, V11: 6, V17: 1 }));
    // P = (100 + 100 + 0) / 3 = 66,7
    expect(res.tendencies.P.score).toBe(66.7);
    expect(res.tendencies.P.level).toBe('HIGH');
  });

  it('null bila kurang dari separuh variabel penyusun punya data', () => {
    const res = scoreRespondent([
      { code: 'V10_2', value: 6 },
      { code: 'V10_3', value: 6 },
    ]);
    // P butuh minimal 2 dari 3 variabel; baru 1.
    expect(res.tendencies.P.score).toBeNull();
    // S hanya V06, belum terjawab.
    expect(res.tendencies.S.score).toBeNull();
  });

  it('data parsial yang cukup tetap dihitung dari variabel yang ada', () => {
    const res = scoreRespondent(likertAnswers({ V10: 6, V11: 6 }));
    expect(res.tendencies.P.score).toBe(100);
  });
});

describe('tipe pembeli', () => {
  it('satu tipe bila skor tertinggi unggul ≥ 5 poin dari peringkat 2', () => {
    const res = scoreRespondent(baseline({ V14: 6, V15: 6 }));
    expect(res.type.kind).toBe('SINGLE');
    expect(res.type.codes).toEqual(['H']);
    expect(res.type.label).toBe('Pemburu harga');
  });

  it('campuran bila selisih kurang dari 5 poin', () => {
    // H = 80, I = 80 (V03, V05 = 5), lainnya 40.
    const res = scoreRespondent(baseline({ V14: 5, V15: 5, V03: 5, V05: 5 }));
    expect(res.type.kind).toBe('MIXED');
    expect(res.type.codes).toEqual(['H', 'I']);
    expect(res.type.label).toBe('Campuran: Pemburu harga dan Pembeli impulsif');
  });

  it('selisih tepat 5 poin dihitung satu tipe', () => {
    // H = (80 + 80) / 2 = 80; K = (V02 rata-rata 4,5 → 70, V04 5 → 80) / 2 = 75.
    const res = scoreRespondent([
      ...likertAnswers({ V14: 5, V15: 5, V04: 5 }),
      { code: 'V02_2', value: 5 },
      { code: 'V02_3', value: 4 },
    ]);
    expect(res.tendencies.H.score).toBe(80);
    expect(res.tendencies.K.score).toBe(75);
    expect(res.type.kind).toBe('SINGLE');
    expect(res.type.codes).toEqual(['H']);
  });

  it('seri persis diurutkan: pola pilihan lebih banyak, lalu urutan kode', () => {
    const answers = [
      ...baseline({ V14: 5, V15: 5, V03: 5, V05: 5 }),
      // dua pilihan bertag I, satu bertag H
      { code: 'V14_1', value: 1 }, // I
      { code: 'V03_2', value: 1 }, // I
      { code: 'V13_2', value: 1 }, // H
    ];
    const res = scoreRespondent(answers);
    expect(res.type.kind).toBe('MIXED');
    expect(res.type.codes).toEqual(['I', 'H']);
  });

  it('tanpa kecenderungan terhitung → belum cukup data', () => {
    const res = scoreRespondent([]);
    expect(res.type.kind).toBe('INSUFFICIENT');
    expect(res.type.codes).toEqual([]);
    expect(res.type.label).toBe('Belum cukup data');
  });

  it('hanya satu kecenderungan terhitung → satu tipe', () => {
    const res = scoreRespondent(likertAnswers({ V06: 5 }));
    expect(res.type.kind).toBe('SINGLE');
    expect(res.type.codes).toEqual(['S']);
  });
});

describe('pola pilihan dan konsistensi', () => {
  it('menghitung tag per opsi; opsi F (6) dan soal tanpa tag tidak dihitung', () => {
    const res = scoreRespondent([
      { code: 'V01_1', value: 1 }, // H
      { code: 'V02_1', value: 3 }, // S
      { code: 'V14_1', value: 6 }, // lain
      { code: 'V07_2', value: 2 }, // soal prioritas
    ]);
    expect(res.choicePattern.counts).toEqual({ H: 1, K: 0, S: 1, I: 0, W: 0, P: 0 });
    expect(res.choicePattern.answered).toBe(3);
    expect(res.choicePattern.topCodes).toEqual(['H', 'S']);
  });

  it('konsisten bila tag terbanyak sama dengan tipe utama', () => {
    const res = scoreRespondent([
      ...baseline({ V14: 6, V15: 6 }),
      { code: 'V01_1', value: 1 }, // H
      { code: 'V13_2', value: 2 }, // H
      { code: 'V05_3', value: 1 }, // I
    ]);
    expect(res.consistency).toBe('KONSISTEN');
  });

  it('campuran bila pilihan terbanyak bukan tipe utama', () => {
    const res = scoreRespondent([
      ...baseline({ V14: 6, V15: 6 }),
      { code: 'V14_1', value: 1 }, // I
      { code: 'V03_2', value: 1 }, // I
    ]);
    expect(res.consistency).toBe('CAMPURAN');
  });

  it('tanpa jawaban pilihan atau tanpa tipe → null', () => {
    expect(scoreRespondent(baseline({ V14: 6, V15: 6 })).consistency).toBeNull();
    expect(scoreRespondent([{ code: 'V01_1', value: 1 }]).consistency).toBeNull();
  });

  it('prioritas memuat soal tanpa tag yang dijawab, urut kode soal instrumen', () => {
    const res = scoreRespondent([
      { code: 'V20_2', value: 4 },
      { code: 'V07_2', value: 1 },
    ]);
    expect(res.priorities).toEqual([
      { code: 'V07_2', variable: 'V07', value: 1 },
      { code: 'V20_2', variable: 'V20', value: 4 },
    ]);
  });
});

describe('kelompok usia', () => {
  it('batas bawah inklusif', () => {
    const key = (age) => ageBand(age);
    expect(key(10)).toBe('LT_20');
    expect(key(19)).toBe('LT_20');
    expect(key(20)).toBe('20_24');
    expect(key(24)).toBe('20_24');
    expect(key(25)).toBe('25_29');
    expect(key(29)).toBe('25_29');
    expect(key(30)).toBe('30_39');
    expect(key(39)).toBe('30_39');
    expect(key(40)).toBe('GTE_40');
    expect(key(100)).toBe('GTE_40');
  });

  it('usia bukan bilangan bulat atau negatif → null; konfigurasi lengkap 5 kelompok', () => {
    expect(ageBand(null)).toBeNull();
    expect(ageBand(24.5)).toBeNull();
    expect(ageBand(-1)).toBeNull();
    expect(AGE_BANDS).toHaveLength(5);
  });
});

describe('deterministik', () => {
  it('jawaban sama → hasil sama, urutan jawaban tidak berpengaruh', () => {
    const answers = [
      ...baseline({ V14: 6, V15: 5 }),
      { code: 'V14_1', value: 2 },
      { code: 'V03_2', value: 1 },
    ];
    const a = scoreRespondent(answers);
    const b = scoreRespondent([...answers].reverse());
    expect(b).toEqual(a);
  });
});

describe('kecenderungan tertinggi dan terendah', () => {
  const extremes = (answers) => tendencyExtremes(scoreRespondent(answers));

  it('skor tertinggi dan terendah dari enam kecenderungan', () => {
    const res = extremes(baseline({ V14: 6, V15: 6, V06: 1 }));
    expect(res.highest).toEqual({ code: 'H', score: 100 });
    expect(res.lowest).toEqual({ code: 'S', score: 0 });
  });

  it('seri: urutan sama dengan penentu tipe utama (pola pilihan, lalu kode)', () => {
    expect(extremes(baseline())).toMatchObject({ highest: { code: 'H' }, lowest: { code: 'P' } });
    // V14_1 opsi D = W: pola pilihan mengangkat W saat skor seri.
    const withChoice = extremes([...baseline(), { code: 'V14_1', value: 4 }]);
    expect(withChoice.highest.code).toBe('W');
  });

  it('hanya satu skor → terendah null; tanpa jawaban → keduanya null', () => {
    expect(extremes(likertAnswers({ V06: 5 }))).toEqual({
      highest: { code: 'S', score: 80 },
      lowest: null,
    });
    expect(extremes([])).toEqual({ highest: null, lowest: null });
  });
});
