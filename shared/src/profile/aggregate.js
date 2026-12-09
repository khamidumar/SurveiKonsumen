import {
  GENDER_LABEL,
  GENDER_VALUES,
  INCOME_RANGE_LABEL,
  INCOME_RANGE_VALUES,
  PRODUCT_CRITERIA_LABEL,
} from '../constants.js';
import {
  AGE_BANDS,
  RELIABILITY_MIN_N,
  RELIABILITY_THRESHOLD,
  SMALL_GROUP_N,
  TENDENCY_CODES,
  TENDENCY_LABEL,
  TENDENCY_VARIABLES,
  VARIABLES,
} from './config.js';
import { ageBand } from './score.js';

export const GROUP_BY_VALUES = ['none', 'gender', 'pendapatan', 'usia', 'gender_usia'];

/** Kunci kategori tipe pembeli di dashboard: enam kode, MIX (campuran), NA (belum cukup data). */
export const TYPE_KEYS = [...TENDENCY_CODES, 'MIX'];
export const TYPE_LABEL = { ...TENDENCY_LABEL, MIX: 'Campuran', NA: 'Belum cukup data' };

const NULL_KEY = 'NULL';
const NULL_LABEL = 'Tidak diisi';
const AGE_LABEL = Object.fromEntries(AGE_BANDS.map((b) => [b.key, b.label]));

export function typeKey(profile) {
  if (profile.type.kind === 'INSUFFICIENT') return 'NA';
  return profile.type.kind === 'MIXED' ? 'MIX' : profile.type.codes[0];
}

/** Persen bulat yang jumlahnya tepat 100 (metode sisa terbesar; seri → indeks lebih kecil). */
export function largestRemainderPercents(counts) {
  const total = counts.reduce((s, c) => s + c, 0);
  if (total === 0) return counts.map(() => 0);
  const exact = counts.map((c) => (c / total) * 100);
  const floors = exact.map(Math.floor);
  let left = 100 - floors.reduce((s, f) => s + f, 0);
  const order = exact
    .map((e, i) => ({ i, rest: e - floors[i] }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i] += 1;
    left -= 1;
  }
  return floors;
}

const orderIndex = (list, key) => {
  const i = list.indexOf(key);
  return i === -1 ? list.length : i;
};

const GENDER_ORDER = [...GENDER_VALUES, NULL_KEY];
const INCOME_ORDER = [...INCOME_RANGE_VALUES, NULL_KEY];
const AGE_ORDER = [...AGE_BANDS.map((b) => b.key), NULL_KEY];

const genderKey = (item) => (GENDER_VALUES.includes(item.gender) ? item.gender : NULL_KEY);
const incomeKey = (item) =>
  INCOME_RANGE_VALUES.includes(item.pendapatan) ? item.pendapatan : NULL_KEY;
const usiaKey = (item) => ageBand(item.usia) ?? NULL_KEY;

const genderText = (key) => GENDER_LABEL[key] ?? NULL_LABEL;
const incomeText = (key) => INCOME_RANGE_LABEL[key] ?? NULL_LABEL;
const usiaText = (key) => AGE_LABEL[key] ?? NULL_LABEL;

/** Definisi pengelompokan: kunci, label, dan urutan (tuple angka untuk pengurutan stabil). */
const GROUPERS = {
  none: {
    key: () => 'all',
    label: () => 'Semua responden',
    order: () => [0],
  },
  gender: {
    key: genderKey,
    label: (item) => genderText(genderKey(item)),
    order: (item) => [orderIndex(GENDER_ORDER, genderKey(item))],
  },
  pendapatan: {
    key: incomeKey,
    label: (item) => incomeText(incomeKey(item)),
    order: (item) => [orderIndex(INCOME_ORDER, incomeKey(item))],
  },
  usia: {
    key: usiaKey,
    label: (item) => usiaText(usiaKey(item)),
    order: (item) => [orderIndex(AGE_ORDER, usiaKey(item))],
  },
  gender_usia: {
    key: (item) => `${genderKey(item)}|${usiaKey(item)}`,
    label: (item) => `${genderText(genderKey(item))} · ${usiaText(usiaKey(item))}`,
    order: (item) => [
      orderIndex(GENDER_ORDER, genderKey(item)),
      orderIndex(AGE_ORDER, usiaKey(item)),
    ],
  },
};

const compareTuple = (a, b) => {
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
};

const round1 = (n) => Math.round(n * 10) / 10;

function summarize(key, label, members) {
  const counts = Object.fromEntries([...TYPE_KEYS, 'NA'].map((k) => [k, 0]));
  for (const m of members) counts[typeKey(m.profile)] += 1;
  const percents = largestRemainderPercents(TYPE_KEYS.map((k) => counts[k]));
  const means = {};
  for (const code of TENDENCY_CODES) {
    const scores = members.map((m) => m.profile.tendencies[code].score).filter((s) => s !== null);
    means[code] =
      scores.length === 0 ? null : round1(scores.reduce((s, x) => s + x, 0) / scores.length);
  }
  return {
    key,
    label,
    n: members.length,
    small: members.length < SMALL_GROUP_N,
    insufficient: counts.NA,
    distribution: TYPE_KEYS.map((k, i) => ({
      key: k,
      label: TYPE_LABEL[k],
      count: counts[k],
      percent: percents[i],
    })),
    means,
  };
}

/**
 * Kelompokkan responden (`{ gender, pendapatan, usia, profile }`) dan hitung sebaran tipe pembeli
 * dalam persen (dari yang sudah punya tipe) plus rata-rata skor kecenderungan. `none` selalu
 * menghasilkan satu kelompok, lainnya hanya kelompok yang berisi responden.
 */
export function buildGroups(items, groupBy) {
  const grouper = GROUPERS[groupBy];
  if (!grouper) throw new RangeError(`Pengelompokan tidak dikenal: ${groupBy}`);
  if (groupBy === 'none') return [summarize('all', grouper.label(), items)];
  const map = new Map();
  for (const item of items) {
    const key = grouper.key(item);
    if (!map.has(key))
      map.set(key, { label: grouper.label(item), order: grouper.order(item), members: [] });
    map.get(key).members.push(item);
  }
  return [...map.entries()]
    .sort(([, a], [, b]) => compareTuple(a.order, b.order))
    .map(([key, g]) => summarize(key, g.label, g.members));
}

/** Silang tipe pembeli × kriteria dominan terbeli, hanya responden yang sudah checkout. */
export function kriteriaCross(items) {
  const rows = [];
  for (const key of TYPE_KEYS) {
    const members = items.filter((i) => i.kriteriaDominan && typeKey(i.profile) === key);
    if (members.length === 0) continue;
    const counts = new Map();
    for (const m of members)
      counts.set(m.kriteriaDominan, (counts.get(m.kriteriaDominan) ?? 0) + 1);
    const entries = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const percents = largestRemainderPercents(entries.map(([, c]) => c));
    rows.push({
      key,
      label: TYPE_LABEL[key],
      n: members.length,
      kriteria: entries.map(([k, count], i) => ({
        key: k,
        label: PRODUCT_CRITERIA_LABEL[k] ?? k,
        count,
        percent: percents[i],
      })),
    });
  }
  return rows;
}

function cronbachAlpha(matrix) {
  const n = matrix.length;
  const k = matrix[0].length;
  const variance = (values) => {
    const mean = values.reduce((s, x) => s + x, 0) / values.length;
    return values.reduce((s, x) => s + (x - mean) ** 2, 0) / (values.length - 1);
  };
  const itemVariances = Array.from({ length: k }, (_, j) => variance(matrix.map((row) => row[j])));
  const totalVariance = variance(matrix.map((row) => row.reduce((s, x) => s + x, 0)));
  if (n < 2 || totalVariance === 0) return null;
  const sumItem = itemVariances.reduce((s, v) => s + v, 0);
  return (k / (k - 1)) * (1 - sumItem / totalVariance);
}

const itemsOfTendency = (code) =>
  TENDENCY_VARIABLES[code].flatMap((v) => VARIABLES.find((x) => x.code === v).likert);

/**
 * Mutu skala: Cronbach α tiap kecenderungan dari responden yang menjawab semua butirnya.
 * α hanya dihitung bila n ≥ RELIABILITY_MIN_N; varians nol → null.
 */
export function scaleReliability(items) {
  return TENDENCY_CODES.map((code) => {
    const codes = itemsOfTendency(code);
    const matrix = items
      .map((i) => codes.map((c) => i.profile.likert[c]))
      .filter((row) => row.every((v) => v !== undefined));
    const enough = matrix.length >= RELIABILITY_MIN_N;
    const alpha = enough ? cronbachAlpha(matrix) : null;
    return {
      code,
      label: TENDENCY_LABEL[code],
      itemCount: codes.length,
      n: matrix.length,
      alpha: alpha === null ? null : Math.round(alpha * 1000) / 1000,
      acceptable: alpha === null ? null : alpha >= RELIABILITY_THRESHOLD,
    };
  });
}
