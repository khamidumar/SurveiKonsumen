/** Batas usia responden yang diizinkan (PRD §5.2). */
export const MIN_AGE = 10;
export const MAX_AGE = 100;

export const SERVER_TIMEZONE = 'Asia/Jakarta';

export const GENDER_VALUES = ['LAKI_LAKI', 'PEREMPUAN'];
export const RESPONDENT_STATUS_VALUES = ['REGISTERED', 'SURVEYING', 'SHOPPING', 'COMPLETED'];
export const GENDER_TAG_VALUES = ['PRIA', 'WANITA', 'UNISEX'];
export const PRODUCT_CRITERIA_VALUES = [
  'DISKON_BESAR',
  'HARGA_MURAH',
  'HARGA_NORMAL',
  'RATING_TINGGI_HARGA_NORMAL',
  'TERLARIS',
  'PREMIUM_MAHAL',
  'LAINNYA',
];

/** Event yang hanya boleh dicatat oleh server (aksi bisnis). */
export const SERVER_EVENT_TYPES = [
  'STAGE_ENTER',
  'STAGE_COMPLETE',
  'CART_ADD',
  'CART_QTY_CHANGE',
  'CART_REMOVE',
  'INSUFFICIENT_BALANCE',
  'CHECKOUT_SUCCESS',
];

/** Event murni UI yang dikirim klien lewat POST /api/events. */
export const CLIENT_EVENT_TYPES = [
  'PRODUCT_VIEW_OPEN',
  'PRODUCT_VIEW_CLOSE',
  'CATEGORY_FILTER',
  'CHECKOUT_CONFIRM_OPEN',
  'CHECKOUT_CONFIRM_CANCEL',
];

export const ALL_EVENT_TYPES = [...SERVER_EVENT_TYPES, ...CLIENT_EVENT_TYPES];

export function isClientEventType(type) {
  return CLIENT_EVENT_TYPES.includes(type);
}

/** Nama sheet ekspor (PRD §11), urutan tetap. */
export const EXPORT_SHEET_NAMES = [
  'Data_Responden',
  'Jawaban_Likert',
  'Transaksi_Belanja',
  'Detail_Item_Belanja',
  'Log_Perilaku',
  'Katalog_Ditampilkan',
  'Kamus_Soal',
  'Kamus_Produk',
];

/** Rute halaman responden menurut status (dipakai server dan klien). */
export function nextRouteForStatus(status) {
  switch (status) {
    case 'REGISTERED':
    case 'SURVEYING':
      return '/survei';
    case 'SHOPPING':
      return '/belanja';
    case 'COMPLETED':
      return '/selesai';
    default:
      return '/';
  }
}
