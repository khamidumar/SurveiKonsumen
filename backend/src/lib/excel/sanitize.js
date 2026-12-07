/**
 * Proteksi formula injection untuk ekspor Excel/CSV: sel teks berawalan `=`, `+`, `-`, `@`,
 * tab, atau CR diberi awalan `'`. Angka asli (termasuk negatif) tetap angka.
 */
const DANGEROUS_PREFIX = /^[=+\-@\t\r]/;

export function isDangerousText(value) {
  return DANGEROUS_PREFIX.test(value);
}

export function sanitizeText(value) {
  return isDangerousText(value) ? `'${value}` : value;
}

export function textCell(value) {
  if (value === null || value === undefined) return null;
  return sanitizeText(String(value));
}

export function numberCell(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  return value;
}

export function jsonCell(value) {
  if (value === null || value === undefined) return null;
  try {
    return sanitizeText(JSON.stringify(value));
  } catch {
    return null;
  }
}
