/** `saldo_awal` -> `saldoAwal`. */
export function toCamel(key) {
  return key.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
}

/** Ubah satu baris DB (snake_case) menjadi objek domain (camelCase). */
export function camelRow(row) {
  if (!row) return null;
  const out = {};
  for (const [key, value] of Object.entries(row)) out[toCamel(key)] = value;
  return out;
}

/**
 * Pola LIKE aman dari input pengguna: `%`, `_`, dan `\` di-escape.
 * Dipakai bersama `ILIKE $n ESCAPE '\'`.
 */
export function likePattern(input) {
  return `%${String(input).replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}
