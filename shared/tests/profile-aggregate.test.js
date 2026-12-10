import { describe, expect, it } from 'vitest';

import {
  RELIABILITY_MIN_N,
  SMALL_GROUP_N,
  TENDENCY_CODES,
  TENDENCY_VARIABLES,
  VARIABLES,
} from '../src/profile/config.js';
import {
  buildGroups,
  kriteriaCross,
  largestRemainderPercents,
  scaleReliability,
  typeKey,
} from '../src/profile/aggregate.js';
import { scoreRespondent } from '../src/profile/score.js';

const variable = (code) => VARIABLES.find((v) => v.code === code);

/** Responden bertipe satu kecenderungan: variabelnya 6, semua variabel penyusun lain 3. */
function answersOf(code, high = 6) {
  const all = [...new Set(Object.values(TENDENCY_VARIABLES).flat())];
  const hot = new Set(TENDENCY_VARIABLES[code]);
  return all.flatMap((v) =>
    variable(v).likert.map((item) => ({ code: item, value: hot.has(v) ? high : 3 })),
  );
}

function respondent(code, attrs = {}) {
  return {
    gender: 'LAKI_LAKI',
    pendapatan: '3_5JT',
    usia: 22,
    kriteriaDominan: null,
    ...attrs,
    profile: scoreRespondent(code ? answersOf(code) : []),
  };
}

describe('largestRemainderPercents', () => {
  it('jumlah selalu 100 dan urutan indeks terjaga', () => {
    expect(largestRemainderPercents([1, 1, 1])).toEqual([34, 33, 33]);
    expect(largestRemainderPercents([2, 1])).toEqual([67, 33]);
    expect(largestRemainderPercents([5])).toEqual([100]);
    const p = largestRemainderPercents([7, 11, 13, 17, 19]);
    expect(p.reduce((s, x) => s + x, 0)).toBe(100);
  });

  it('semua nol → semua nol', () => {
    expect(largestRemainderPercents([0, 0, 0])).toEqual([0, 0, 0]);
    expect(largestRemainderPercents([])).toEqual([]);
  });
});

describe('typeKey', () => {
  it('kode untuk satu tipe, MIX untuk campuran, NA bila belum cukup data', () => {
    expect(typeKey(scoreRespondent(answersOf('H')))).toBe('H');
    expect(typeKey(scoreRespondent([]))).toBe('NA');
    const mixed = scoreRespondent([
      ...variable('V14').likert.map((code) => ({ code, value: 6 })),
      ...variable('V15').likert.map((code) => ({ code, value: 6 })),
      ...variable('V03').likert.map((code) => ({ code, value: 6 })),
      ...variable('V05').likert.map((code) => ({ code, value: 6 })),
    ]);
    expect(typeKey(mixed)).toBe('MIX');
  });
});

describe('buildGroups', () => {
  const items = [
    respondent('H', { gender: 'LAKI_LAKI', usia: 22 }),
    respondent('H', { gender: 'LAKI_LAKI', usia: 23 }),
    respondent('I', { gender: 'LAKI_LAKI', usia: 31 }),
    respondent('W', { gender: 'PEREMPUAN', usia: 22 }),
    respondent('H', { gender: null, usia: 45 }),
    respondent(null, { gender: 'PEREMPUAN', usia: 19 }),
  ];

  it('tanpa pengelompokan: satu kelompok semua; sebaran persen dari yang punya tipe', () => {
    const [all] = buildGroups(items, 'none');
    expect(all.key).toBe('all');
    expect(all.n).toBe(6);
    expect(all.insufficient).toBe(1);
    const byKey = Object.fromEntries(all.distribution.map((d) => [d.key, d]));
    expect(byKey.H.count).toBe(3);
    expect(byKey.H.percent).toBe(60);
    expect(byKey.I.percent).toBe(20);
    expect(byKey.W.percent).toBe(20);
    expect(all.distribution.reduce((s, d) => s + d.percent, 0)).toBe(100);
  });

  it('per gender: urutan tetap, gender kosong = "Tidak diisi" di akhir', () => {
    const groups = buildGroups(items, 'gender');
    expect(groups.map((g) => g.key)).toEqual(['LAKI_LAKI', 'PEREMPUAN', 'NULL']);
    expect(groups[2].label).toBe('Tidak diisi');
    expect(groups.map((g) => g.n)).toEqual([3, 2, 1]);
  });

  it('per usia: kelompok kosong dihilangkan, urutan dari muda ke tua', () => {
    const groups = buildGroups(items, 'usia');
    expect(groups.map((g) => g.key)).toEqual(['LT_20', '20_24', '30_39', 'GTE_40']);
  });

  it('gender × usia: kunci gabungan, urut gender lalu usia', () => {
    const groups = buildGroups(items, 'gender_usia');
    expect(groups.map((g) => g.key)).toEqual([
      'LAKI_LAKI|20_24',
      'LAKI_LAKI|30_39',
      'PEREMPUAN|LT_20',
      'PEREMPUAN|20_24',
      'NULL|GTE_40',
    ]);
    expect(groups[0].label).toBe('Laki-laki · 20-24');
  });

  it('tanda sampel kecil bila n < batas; rata-rata skor kecenderungan per kelompok', () => {
    const [all] = buildGroups(items, 'none');
    expect(all.small).toBe(all.n < SMALL_GROUP_N);
    expect(all.small).toBe(false);
    const groups = buildGroups(items, 'gender');
    expect(groups[2].small).toBe(true);
    expect(groups[0].means.H).toBe(Math.round(((100 + 100 + 40) / 3) * 10) / 10);
    expect(Object.keys(groups[0].means)).toEqual(TENDENCY_CODES);
  });

  it('daftar kosong → tanpa kelompok (none → satu kelompok n=0)', () => {
    expect(buildGroups([], 'gender')).toEqual([]);
    const [all] = buildGroups([], 'none');
    expect(all.n).toBe(0);
    expect(all.distribution.every((d) => d.percent === 0)).toBe(true);
  });

  it('pengelompokan tak dikenal ditolak', () => {
    expect(() => buildGroups(items, 'agama')).toThrow();
  });
});

describe('kriteriaCross', () => {
  it('silang tipe × kriteria dominan terbeli; hanya responden yang sudah checkout', () => {
    const items = [
      respondent('H', { kriteriaDominan: 'HARGA_MURAH' }),
      respondent('H', { kriteriaDominan: 'HARGA_MURAH' }),
      respondent('H', { kriteriaDominan: 'TERLARIS' }),
      respondent('I', { kriteriaDominan: 'DISKON_BESAR' }),
      respondent('I', { kriteriaDominan: null }),
    ];
    const rows = kriteriaCross(items);
    const h = rows.find((r) => r.key === 'H');
    expect(h.n).toBe(3);
    expect(h.kriteria.find((k) => k.key === 'HARGA_MURAH')).toMatchObject({
      count: 2,
      percent: 67,
    });
    expect(h.kriteria.reduce((s, k) => s + k.percent, 0)).toBe(100);
    expect(rows.find((r) => r.key === 'I').n).toBe(1);
    expect(rows.some((r) => r.key === 'W')).toBe(false);
  });
});

describe('scaleReliability', () => {
  /** Responden dengan semua 60... hanya butir Likert; nilai dibangkitkan dari pola. */
  function withValues(fn) {
    const answers = VARIABLES.flatMap((v) =>
      v.likert.map((code, i) => ({ code, value: fn(v.code, i) })),
    );
    return {
      gender: null,
      pendapatan: null,
      usia: 20,
      kriteriaDominan: null,
      profile: scoreRespondent(answers),
    };
  }

  it('n di bawah batas → α null', () => {
    const items = Array.from({ length: RELIABILITY_MIN_N - 1 }, (_, i) =>
      withValues(() => (i % 6) + 1),
    );
    const rel = scaleReliability(items);
    expect(rel.every((r) => r.alpha === null)).toBe(true);
    expect(rel[0].n).toBe(RELIABILITY_MIN_N - 1);
  });

  it('butir sangat selaras → α mendekati 1; butir tak berkorelasi → α rendah', () => {
    const together = Array.from({ length: 40 }, (_, i) => withValues(() => (i % 6) + 1));
    const aligned = scaleReliability(together);
    expect(aligned.find((r) => r.code === 'H').alpha).toBeGreaterThan(0.99);

    // Butir S (V06, 3 butir): dua butir pertama disusun sebagai kisi 6 × 6 (i mod 6 dan i ÷ 6)
    // sehingga tidak berkorelasi; butir ketiga konstan (varians 0). α tepat 0.
    const grid = Array.from({ length: 36 }, (_, i) =>
      withValues((v, k) => {
        if (v !== 'V06' || k === 2) return 3;
        return k === 0 ? (i % 6) + 1 : Math.floor(i / 6) + 1;
      }),
    );
    const s = scaleReliability(grid).find((r) => r.code === 'S');
    expect(s.n).toBe(36);
    expect(s.alpha).toBe(0);
    expect(s.acceptable).toBe(false);
  });

  it('semua enam kecenderungan dilaporkan dengan jumlah butir sesuai konfigurasi', () => {
    const rel = scaleReliability([]);
    expect(rel.map((r) => r.code)).toEqual(TENDENCY_CODES);
    expect(Object.fromEntries(rel.map((r) => [r.code, r.itemCount]))).toEqual({
      H: 4,
      K: 4,
      S: 3, // V06 menampung V07_1 sejak konfigurasi versi 2
      I: 4,
      W: 4,
      P: 6,
    });
  });

  it('varians nol (semua jawab sama) → α null', () => {
    const items = Array.from({ length: 35 }, () => withValues(() => 4));
    expect(scaleReliability(items).every((r) => r.alpha === null)).toBe(true);
  });
});
