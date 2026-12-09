/**
 * Pagination sisi klien untuk daftar yang sudah dimuat penuh.
 * `page` dijepit ke 1..totalPages; `offset` = indeks global item pertama di halaman.
 */
export function paginate(list, page, size) {
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);
  const offset = (current - 1) * size;
  const items = list.slice(offset, offset + size);
  return {
    items,
    page: current,
    totalPages,
    total,
    offset,
    from: total === 0 ? 0 : offset + 1,
    to: offset + items.length,
  };
}
