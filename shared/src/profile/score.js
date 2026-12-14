import {
  AGE_BANDS,
  CHOICE_TAGS,
  LEVEL_HIGH_FROM,
  LEVEL_LOW_BELOW,
  MIXED_MARGIN,
  PRIORITY_QUESTIONS,
  PROFILE_CONFIG_VERSION,
  TENDENCY_CODES,
  TENDENCY_LABEL,
  TENDENCY_VARIABLES,
  VARIABLES,
} from './config.js';

const EPSILON = 1e-9;
const LIKERT_MIN = 1;
const LIKERT_MAX = 6;
const OPTION_OTHER = 6;

const round1 = (n) => Math.round(n * 10) / 10;
const isLikertValue = (v) => Number.isInteger(v) && v >= LIKERT_MIN && v <= LIKERT_MAX;

/** Tingkat skor 0-100. Toleransi kecil agar 100/3 hasil rata-rata tiga variabel tidak meleset. */
export function levelOf(score) {
  if (score === null || score === undefined) return null;
  if (score + EPSILON < LEVEL_LOW_BELOW) return 'LOW';
  if (score + EPSILON < LEVEL_HIGH_FROM) return 'MID';
  return 'HIGH';
}

/** Kelompok usia dashboard; null bila usia bukan bilangan bulat tidak negatif. */
export function ageBand(usia) {
  if (!Number.isInteger(usia) || usia < 0) return null;
  let found = AGE_BANDS[0];
  for (const band of AGE_BANDS) if (usia >= band.from) found = band;
  return found.key;
}

/** Nilai 1-6 → skor 0-100. */
const toScore = (mean) => ((mean - LIKERT_MIN) / (LIKERT_MAX - LIKERT_MIN)) * 100;

const LIKERT_ITEM_CODES = new Set(VARIABLES.flatMap((v) => v.likert));

/**
 * Nilai efektif per kode soal. Butir Likert yang ditandai `reversed` (soal berarah terbalik)
 * dibalik menjadi 7 − nilai hanya untuk perhitungan skor; data mentah tidak disentuh.
 */
function indexAnswers(answers) {
  const byCode = new Map();
  for (const a of answers) {
    if (!a || typeof a.code !== 'string') continue;
    const flip = a.reversed === true && LIKERT_ITEM_CODES.has(a.code) && isLikertValue(a.value);
    byCode.set(a.code, flip ? LIKERT_MIN + LIKERT_MAX - a.value : a.value);
  }
  return byCode;
}

function scoreVariables(byCode) {
  const variables = {};
  const likert = {};
  const raw = {};
  for (const v of VARIABLES) {
    const values = v.likert.map((code) => byCode.get(code)).filter(isLikertValue);
    v.likert.forEach((code) => {
      if (isLikertValue(byCode.get(code))) likert[code] = byCode.get(code);
    });
    if (values.length === 0) {
      variables[v.code] = { score: null, answered: 0 };
      raw[v.code] = null;
      continue;
    }
    const score = toScore(values.reduce((s, x) => s + x, 0) / values.length);
    raw[v.code] = score;
    variables[v.code] = { score: round1(score), answered: values.length };
  }
  return { variables, likert, raw };
}

function scoreTendencies(raw) {
  const tendencies = {};
  for (const code of TENDENCY_CODES) {
    const parts = TENDENCY_VARIABLES[code];
    const present = parts.map((c) => raw[c]).filter((s) => s !== null);
    if (present.length < Math.ceil(parts.length / 2)) {
      tendencies[code] = { score: null, level: null, covered: present.length };
      continue;
    }
    const score = present.reduce((s, x) => s + x, 0) / present.length;
    tendencies[code] = { score: round1(score), level: levelOf(score), covered: present.length };
  }
  return tendencies;
}

function choicePattern(byCode) {
  const counts = Object.fromEntries(TENDENCY_CODES.map((c) => [c, 0]));
  let answered = 0;
  for (const [question, tags] of Object.entries(CHOICE_TAGS)) {
    const value = byCode.get(question);
    if (!isLikertValue(value)) continue;
    answered += 1;
    if (value < OPTION_OTHER) counts[tags[value - 1]] += 1;
  }
  const max = Math.max(...Object.values(counts));
  const topCodes = max > 0 ? TENDENCY_CODES.filter((c) => counts[c] === max) : [];
  return { counts, answered, topCodes };
}

/** Urut: skor turun, lalu pola pilihan terbanyak, lalu urutan kode tetap. */
function rankTendencies(tendencies, counts) {
  return TENDENCY_CODES.filter((c) => tendencies[c].score !== null).sort(
    (a, b) =>
      tendencies[b].score - tendencies[a].score ||
      counts[b] - counts[a] ||
      TENDENCY_CODES.indexOf(a) - TENDENCY_CODES.indexOf(b),
  );
}

/**
 * Kecenderungan tertinggi dan terendah sebuah profil (`{ code, score }`), untuk daftar
 * responden. `lowest` null bila hanya satu kecenderungan yang punya skor.
 */
export function tendencyExtremes({ tendencies, choicePattern: pattern }) {
  const ranked = rankTendencies(tendencies, pattern.counts);
  const entry = (code) => (code ? { code, score: tendencies[code].score } : null);
  return {
    highest: entry(ranked[0]),
    lowest: ranked.length > 1 ? entry(ranked.at(-1)) : null,
  };
}

function pickType(tendencies, counts) {
  const ranked = rankTendencies(tendencies, counts);
  if (ranked.length === 0) return { kind: 'INSUFFICIENT', codes: [], label: 'Belum cukup data' };
  const [first, second] = ranked;
  if (second && tendencies[first].score - tendencies[second].score < MIXED_MARGIN - EPSILON) {
    return {
      kind: 'MIXED',
      codes: [first, second],
      label: `Campuran: ${TENDENCY_LABEL[first]} dan ${TENDENCY_LABEL[second]}`,
    };
  }
  return { kind: 'SINGLE', codes: [first], label: TENDENCY_LABEL[first] };
}

function consistencyOf(type, pattern) {
  if (type.kind === 'INSUFFICIENT' || pattern.topCodes.length === 0) return null;
  return type.codes.some((c) => pattern.topCodes.includes(c)) ? 'KONSISTEN' : 'CAMPURAN';
}

function priorityList(byCode) {
  return PRIORITY_QUESTIONS.map((code) => ({
    code,
    variable: code.split('_')[0],
    value: byCode.get(code),
  }))
    .filter((p) => isLikertValue(p.value))
    .sort((a, b) => a.code.localeCompare(b.code));
}

/**
 * Profil kecenderungan satu responden dari jawabannya (`[{ code, value }]`, nilai 1-6).
 * Fungsi murni: jawaban sama → hasil sama, urutan jawaban tidak berpengaruh.
 */
export function scoreRespondent(answers) {
  const byCode = indexAnswers(answers);
  const { variables, likert, raw } = scoreVariables(byCode);
  const tendencies = scoreTendencies(raw);
  const pattern = choicePattern(byCode);
  const type = pickType(tendencies, pattern.counts);
  return {
    configVersion: PROFILE_CONFIG_VERSION,
    variables,
    tendencies,
    type,
    choicePattern: pattern,
    consistency: consistencyOf(type, pattern),
    priorities: priorityList(byCode),
    likert,
  };
}
