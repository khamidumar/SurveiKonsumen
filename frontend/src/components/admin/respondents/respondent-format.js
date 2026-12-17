export const STATUS_LABEL = {
  REGISTERED: 'Terdaftar',
  SURVEYING: 'Mengisi survei',
  SHOPPING: 'Belanja',
  COMPLETED: 'Selesai',
};

export const STATUS_CLASS = {
  REGISTERED: 'bg-muted text-muted-foreground',
  SURVEYING: 'bg-warning/15 text-warning',
  SHOPPING: 'bg-info/15 text-info',
  COMPLETED: 'bg-success/15 text-success',
};

/** Keterangan sampai mana responden mengerjakan; null bila sudah selesai. */
export function progressLabel({ status, answeredCount, totalQuestions }) {
  if (status === 'COMPLETED') return null;
  if (status === 'SHOPPING') return 'Survei lengkap, belum checkout';
  if (!answeredCount) return 'Belum menjawab';
  return `${answeredCount} dari ${totalQuestions} soal`;
}

export function durationLabel(minutes) {
  if (minutes === null || minutes === undefined) return '-';
  return `${minutes.toLocaleString('id-ID', { maximumFractionDigits: 2 })} menit`;
}

export const emptyRespondentFilters = () => ({
  q: '',
  status: '',
  gender: '',
  dateFrom: '',
  dateTo: '',
  sort: 'startedAt',
  order: 'desc',
});

/** Parameter query API: hanya filter yang terisi. */
export function respondentQuery(filters, page, pageSize = 20) {
  const params = { sort: filters.sort, order: filters.order, page, pageSize };
  for (const key of ['status', 'gender', 'dateFrom', 'dateTo']) {
    if (filters[key]) params[key] = filters[key];
  }
  if (filters.q.trim()) params.q = filters.q.trim();
  return params;
}

/** Klik header: kolom baru → naik; kolom sama → balik arah. */
/** Pilihan yang masih tampil setelah daftar berubah (mis. disegarkan otomatis). */
export function keepVisible(selected, items) {
  const visible = new Set(items.map((item) => item.id));
  return selected.filter((id) => visible.has(id));
}

export function nextSort(current, field) {
  const order = current.sort === field && current.order === 'asc' ? 'desc' : 'asc';
  return { sort: field, order };
}

export const EVENT_LABEL = {
  STAGE_ENTER: 'Masuk tahap',
  STAGE_COMPLETE: 'Tahap selesai',
  PRODUCT_VIEW_OPEN: 'Buka detail produk',
  PRODUCT_VIEW_CLOSE: 'Tutup detail produk',
  CART_ADD: 'Tambah ke keranjang',
  CART_QTY_CHANGE: 'Ubah jumlah',
  CART_REMOVE: 'Hapus dari keranjang',
  CATEGORY_FILTER: 'Filter kategori',
  INSUFFICIENT_BALANCE: 'Saldo kurang',
  CHECKOUT_CONFIRM_OPEN: 'Buka konfirmasi checkout',
  CHECKOUT_CONFIRM_CANCEL: 'Batal checkout',
  CHECKOUT_SUCCESS: 'Checkout berhasil',
};

export const yesNo = (value) => (value ? 'Ya' : 'Tidak');

export function attentionLabel(passed) {
  if (passed === null || passed === undefined) return '-';
  return passed ? 'Lulus' : 'Gagal';
}

export function metaText(meta) {
  return meta === null || meta === undefined ? '-' : JSON.stringify(meta);
}
