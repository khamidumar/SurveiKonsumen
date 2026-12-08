/**
 * Aturan versi soal (PRD FR-A-12, v1.9): soal yang sudah berjawaban dibuat versi baru bila
 * isi yang dilihat responden berubah: teks, jenis, opsi pilihan, atau nomor opsi "lain".
 * Fungsi murni, dipakai form admin (server) dan impor soal.
 */
function sameOptions(a, b) {
  const x = Array.isArray(a) ? a : [];
  const y = Array.isArray(b) ? b : [];
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

export function questionContentChanged(existing, next) {
  return (
    existing.text !== next.text ||
    (existing.type ?? 'LIKERT') !== (next.type ?? 'LIKERT') ||
    !sameOptions(existing.options, next.options) ||
    (existing.otherOption ?? null) !== (next.otherOption ?? null)
  );
}
