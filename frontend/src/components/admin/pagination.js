/**
 * Fungsi murni untuk navigasi halaman admin (tanpa Vue, mudah dites).
 */

/** Penanda "..." di antara tombol angka. */
export const GAP = 'gap';

/**
 * Daftar tombol halaman: angka dan penanda GAP. Selalu memuat halaman pertama, terakhir,
 * serta halaman aktif beserta tetangganya, sehingga panjangnya tetap pendek.
 * Contoh: page 7 dari 13 -> [1, GAP, 6, 7, 8, GAP, 13].
 */
export function pageItems(page, totalPages) {
  const last = Math.max(1, Math.trunc(totalPages));
  const current = Math.min(Math.max(1, Math.trunc(page)), last);
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);

  const wanted = new Set([1, last, current - 1, current, current + 1]);
  // Dekat tepi: perpanjang deret supaya jumlah tombol tidak berubah-ubah saat berpindah.
  if (current <= 3) [2, 3, 4].forEach((n) => wanted.add(n));
  if (current >= last - 2) [last - 3, last - 2, last - 1].forEach((n) => wanted.add(n));

  const sorted = [...wanted].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
  const items = [];
  sorted.forEach((n, i) => {
    const gap = i > 0 ? n - sorted[i - 1] : 1;
    // Celah satu halaman ditulis angkanya; penanda "..." hanya untuk celah dua halaman atau lebih.
    if (gap === 2) items.push(n - 1);
    else if (gap > 2) items.push(GAP);
    items.push(n);
  });
  return items;
}

/** Teks rentang baris, mis. "21-40 dari 245 responden". Total 0 menghasilkan "0 responden". */
export function rangeLabel({ page, pageSize, total, unit }) {
  if (total <= 0) return `0 ${unit}`;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const span = from === to ? `${from}` : `${from}-${to}`;
  return `${span} dari ${total.toLocaleString('id-ID')} ${unit}`;
}
