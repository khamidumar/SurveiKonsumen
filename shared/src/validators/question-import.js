import { CHOICE_LETTERS, CHOICE_MIN_OPTIONS, OPTION_TEXT_MAX, SECTION_MAX } from '../constants.js';

export const QUESTION_IMPORT_HEADERS = [
  'kode_soal',
  'jenis',
  'bagian',
  'teks_soal',
  'label_1',
  'label_2',
  'label_3',
  'label_4',
  'label_5',
  'label_6',
  'reverse_coded',
  'attention_check',
  'nilai_diharapkan',
  'aktif',
  'opsi_a',
  'opsi_b',
  'opsi_c',
  'opsi_d',
  'opsi_e',
  'opsi_f',
  'opsi_lain',
];

export const QUESTION_IMPORT_REQUIRED_HEADERS = ['teks_soal'];

function parseBool(v, defaultValue) {
  const s = v.trim().toLowerCase();
  if (!s) return defaultValue;
  if (['ya', 'yes', 'true', '1'].includes(s)) return true;
  if (['tidak', 'no', 'false', '0'].includes(s)) return false;
  return null;
}

function parseIntStrict(v) {
  const s = v.trim();
  if (!s) return null;
  if (!/^-?\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isInteger(n) ? n : null;
}

function parseType(v) {
  const s = v.trim().toLowerCase();
  if (!s || s === 'likert') return 'LIKERT';
  if (s === 'pilihan') return 'CHOICE';
  return null;
}

/** Opsi A–F berurutan tanpa celah + huruf opsi "lain" (kolom `opsi_lain`). */
function parseChoice(row, type, messages) {
  const letters = CHOICE_LETTERS.map((l) => l.toLowerCase());
  const raw = letters.map((l) => (row[`opsi_${l}`] ?? '').trim());
  const otherRaw = (row.opsi_lain ?? '').trim().toUpperCase();
  if (type !== 'CHOICE') {
    if (raw.some(Boolean) || otherRaw) messages.push('Kolom opsi_* hanya untuk jenis pilihan.');
    return { options: null, otherOption: null };
  }
  const count = raw.findLastIndex(Boolean) + 1;
  if (raw.slice(0, count).some((v) => !v))
    messages.push('Opsi harus terisi berurutan mulai opsi_a.');
  if (count < CHOICE_MIN_OPTIONS)
    messages.push(`Soal pilihan butuh minimal ${CHOICE_MIN_OPTIONS} opsi.`);
  raw.forEach((v, i) => {
    if (v.length > OPTION_TEXT_MAX)
      messages.push(`opsi_${letters[i]} maksimal ${OPTION_TEXT_MAX} karakter.`);
  });
  let otherOption = null;
  if (otherRaw) {
    const idx = CHOICE_LETTERS.indexOf(otherRaw);
    if (idx === -1 || idx >= count) messages.push('opsi_lain harus huruf opsi yang terisi (A–F).');
    else otherOption = idx + 1;
  }
  return { options: raw.slice(0, count), otherOption };
}

/** Validasi satu baris impor soal. Hasil: `{ ok: true, data }` atau `{ ok: false, messages }`. */
export function validateQuestionImportRow(row) {
  const messages = [];
  const kodeRaw = (row.kode_soal ?? '').trim();
  let kode = null;
  if (kodeRaw) {
    if (!/^[A-Za-z0-9_-]+$/.test(kodeRaw) || kodeRaw.length > 20)
      messages.push('kode_soal tidak valid (huruf/angka/_/-, maks 20).');
    else kode = kodeRaw.toUpperCase();
  }

  const type = parseType(row.jenis ?? '');
  if (type === null) messages.push('jenis harus likert/pilihan.');
  const section = (row.bagian ?? '').trim() || null;
  if (section && section.length > SECTION_MAX)
    messages.push(`bagian maksimal ${SECTION_MAX} karakter.`);
  const { options, otherOption } = parseChoice(row, type, messages);

  const text = (row.teks_soal ?? '').trim();
  if (!text) messages.push('teks_soal wajib diisi.');
  else if (text.length > 500) messages.push('teks_soal maksimal 500 karakter.');

  const labels = {};
  for (let i = 1; i <= 6; i++) {
    const v = (row[`label_${i}`] ?? '').trim();
    if (v) {
      if (v.length > 100) messages.push(`label_${i} maksimal 100 karakter.`);
      else labels[String(i)] = v;
    }
  }

  const reverse = parseBool(row.reverse_coded ?? '', false);
  if (reverse === null) messages.push('reverse_coded harus ya/tidak.');
  const attention = parseBool(row.attention_check ?? '', false);
  if (attention === null) messages.push('attention_check harus ya/tidak.');
  const aktif = parseBool(row.aktif ?? '', true);
  if (aktif === null) messages.push('aktif harus ya/tidak.');

  let expectedValue = null;
  const expectedRaw = (row.nilai_diharapkan ?? '').trim();
  if (attention) {
    const n = parseIntStrict(expectedRaw);
    if (n === null || n < 1 || n > 6)
      messages.push('nilai_diharapkan wajib integer 1-6 bila attention_check=ya.');
    else expectedValue = n;
  } else if (expectedRaw) {
    const n = parseIntStrict(expectedRaw);
    if (n === null || n < 1 || n > 6) messages.push('nilai_diharapkan harus integer 1-6.');
    else expectedValue = n;
  }

  if (type === 'CHOICE' && (reverse || attention))
    messages.push('reverse_coded dan attention_check hanya untuk soal likert.');

  if (messages.length > 0 || reverse === null || attention === null || aktif === null) {
    return { ok: false, messages };
  }

  return {
    ok: true,
    data: {
      kode,
      type,
      section,
      options,
      otherOption,
      text,
      labels: type === 'LIKERT' && Object.keys(labels).length > 0 ? labels : null,
      isReverseCoded: reverse,
      isAttentionCheck: attention,
      expectedValue,
      isActive: aktif,
    },
  };
}

function mergedLabels(data, existing, headers) {
  const labels = { ...(existing.labels ?? {}) };
  for (let i = 1; i <= 6; i++) {
    if (!headers.includes(`label_${i}`)) continue;
    const value = data.labels?.[String(i)];
    if (value) labels[String(i)] = value;
    else delete labels[String(i)];
  }
  return Object.keys(labels).length > 0 ? labels : null;
}

function mergedChoice(data, existing, headers, type) {
  if (type !== 'CHOICE') return { options: null, otherOption: null };
  if (!headers.includes('jenis'))
    return { options: existing.options, otherOption: existing.otherOption ?? null };
  if (headers.includes('opsi_lain'))
    return { options: data.options, otherOption: data.otherOption };
  const kept = existing.otherOption ?? null;
  return { options: data.options, otherOption: kept <= data.options.length ? kept : null };
}

/**
 * Baris impor untuk soal yang sudah ada: field yang kolomnya tidak ada di header file
 * mempertahankan nilai lama, bukan diisi default baris baru.
 */
export function mergeWithExistingQuestion(data, existing, headers) {
  if (!existing) return data;
  const has = (header) => headers.includes(header);
  const type = has('jenis') ? data.type : (existing.type ?? 'LIKERT');
  const isLikert = type === 'LIKERT';
  const attention =
    isLikert && (has('attention_check') ? data.isAttentionCheck : existing.isAttentionCheck);
  return {
    ...data,
    type,
    ...mergedChoice(data, existing, headers, type),
    section: has('bagian') ? data.section : (existing.section ?? null),
    labels: isLikert ? mergedLabels(data, existing, headers) : null,
    isActive: has('aktif') ? data.isActive : existing.isActive,
    isReverseCoded:
      isLikert && (has('reverse_coded') ? data.isReverseCoded : existing.isReverseCoded),
    isAttentionCheck: attention,
    expectedValue: has('nilai_diharapkan') ? data.expectedValue : (existing.expectedValue ?? null),
  };
}
