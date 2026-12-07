export const QUESTION_IMPORT_HEADERS = [
  'kode_soal',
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

  if (messages.length > 0 || reverse === null || attention === null || aktif === null) {
    return { ok: false, messages };
  }

  return {
    ok: true,
    data: {
      kode,
      text,
      labels: Object.keys(labels).length > 0 ? labels : null,
      isReverseCoded: reverse,
      isAttentionCheck: attention,
      expectedValue,
      isActive: aktif,
    },
  };
}
