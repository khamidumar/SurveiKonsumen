/**
 * BR-10: kriteria/kategori dominan sebuah order = qty terbanyak; seri → nilai Rupiah
 * terbesar; seri lagi → alfabet (locale `id`). Order kosong → null.
 * `rows`: `{ kriteria, kategori, qty, subtotal }` (subtotal integer Rupiah).
 */
function pickDominant(rows, key) {
  if (rows.length === 0) return null;
  const totals = new Map();
  for (const r of rows) {
    const k = key(r);
    const prev = totals.get(k) ?? { qty: 0, rp: 0 };
    prev.qty += r.qty;
    prev.rp += r.subtotal;
    totals.set(k, prev);
  }
  const entries = [...totals.entries()].sort((a, b) => {
    if (b[1].qty !== a[1].qty) return b[1].qty - a[1].qty;
    if (b[1].rp !== a[1].rp) return b[1].rp - a[1].rp;
    return a[0].localeCompare(b[0], 'id');
  });
  return entries[0][0];
}

export const computeDominantCriteria = (rows) => pickDominant(rows, (r) => r.kriteria);
export const computeDominantKategori = (rows) => pickDominant(rows, (r) => r.kategori);
