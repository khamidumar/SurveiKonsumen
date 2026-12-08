/**
 * Waktu disimpan UTC di database. Ekspor dan tampilan admin memakai WIB (UTC+7, tanpa DST).
 */
export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

const pad2 = (n) => String(n).padStart(2, '0');

function toDate(value) {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function wibParts(value) {
  const date = toDate(value);
  if (!date) return null;
  const s = new Date(date.getTime() + WIB_OFFSET_MS);
  return {
    y: s.getUTCFullYear(),
    mo: pad2(s.getUTCMonth() + 1),
    d: pad2(s.getUTCDate()),
    h: pad2(s.getUTCHours()),
    mi: pad2(s.getUTCMinutes()),
    se: pad2(s.getUTCSeconds()),
  };
}

/** `YYYY-MM-DD HH:mm:ss` WIB; kosong bila tidak ada waktu. */
export function formatWibDateTime(value) {
  const p = wibParts(value);
  return p ? `${p.y}-${p.mo}-${p.d} ${p.h}:${p.mi}:${p.se}` : '';
}

/** Cap waktu nama berkas: `YYYYMMDD-HHmm` WIB. */
export function formatWibFileStamp(value) {
  const p = wibParts(value);
  return p ? `${p.y}${p.mo}${p.d}-${p.h}${p.mi}` : '';
}

/** Selisih menit dengan 2 desimal; null bila salah satu waktu belum ada atau terbalik. */
export function minutesBetween(start, end) {
  const a = toDate(start);
  const b = toDate(end);
  if (!a || !b) return null;
  const diff = b.getTime() - a.getTime();
  if (diff < 0) return null;
  return Math.round((diff / 60_000) * 100) / 100;
}

/** Awal hari WIB (`YYYY-MM-DD`) sebagai Date UTC. */
export function startOfWibDay(date) {
  return new Date(`${date}T00:00:00.000+07:00`);
}

/** Akhir hari WIB (inklusif) sebagai Date UTC. */
export function endOfWibDay(date) {
  return new Date(`${date}T23:59:59.999+07:00`);
}
