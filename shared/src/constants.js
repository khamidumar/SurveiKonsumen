/** Batas usia responden yang diizinkan (PRD §5.2). */
export const MIN_AGE = 10;
export const MAX_AGE = 100;

export const SERVER_TIMEZONE = 'Asia/Jakarta';

/** Jenis kelamin responden (PRD v1.18). Kode stabil disimpan di DB dan diekspor. */
export const GENDER_LABEL = {
  LAKI_LAKI: 'Laki-laki',
  PEREMPUAN: 'Perempuan',
};
export const GENDER_VALUES = Object.keys(GENDER_LABEL);

/** Pendapatan / uang saku per bulan (PRD §5.2). Kode stabil disimpan di DB dan diekspor. */
export const INCOME_RANGE_LABEL = {
  LT_1JT: '< Rp1 juta',
  '1_3JT': 'Rp1 juta - Rp2,9 juta',
  '3_5JT': 'Rp3 juta - Rp4,9 juta',
  '5_7JT': 'Rp5 juta - Rp6,9 juta',
  '7_10JT': 'Rp7 juta - Rp9,9 juta',
  GTE_10JT: '≥ Rp10 juta',
};
export const INCOME_RANGE_VALUES = Object.keys(INCOME_RANGE_LABEL);

/** Pengalaman PayLater (PRD §5.2), urutan = opsi A–F instrumen. */
export const PAYLATER_QUESTION =
  'Apakah Anda pernah menggunakan layanan PayLater atau metode pembayaran sejenis (beli sekarang, bayar nanti) saat berbelanja online?';
export const PAYLATER_LABEL = {
  AKTIF_SERING: 'Ya, dan masih sering menggunakannya.',
  SESEKALI: 'Ya, tetapi hanya sesekali menggunakannya.',
  PERNAH_BERHENTI: 'Ya, pernah menggunakan, tetapi sekarang sudah tidak lagi.',
  BELUM_TERTARIK: 'Belum pernah, tetapi tertarik untuk menggunakannya.',
  BELUM_TIDAK_TERTARIK: 'Belum pernah dan tidak tertarik menggunakannya.',
  TIDAK_TAHU: 'Belum mengetahui atau memahami layanan PayLater.',
};
export const PAYLATER_VALUES = Object.keys(PAYLATER_LABEL);

/** Titik mulai pratinjau admin (PRD v1.16 FR-A-50). */
export const PREVIEW_STAGES = ['START', 'SURVEY', 'SHOP'];

/** Data diri tetap untuk responden pratinjau yang dibuat otomatis (tahap SURVEY/SHOP). */
export const PREVIEW_PROFILE = Object.freeze({
  nama: 'Pratinjau Admin',
  tanggalLahir: '2000-01-01',
  gender: 'LAKI_LAKI',
  pendapatan: 'LT_1JT',
  paylater: 'AKTIF_SERING',
});

export const RESPONDENT_STATUS_VALUES = ['REGISTERED', 'SURVEYING', 'SHOPPING', 'COMPLETED'];
export const PRODUCT_CRITERIA_VALUES = [
  'DISKON_BESAR',
  'HARGA_MURAH',
  'HARGA_NORMAL',
  'RATING_TINGGI_HARGA_NORMAL',
  'TERLARIS',
  'PREMIUM_MAHAL',
  'LAINNYA',
];

/** Label kriteria produk untuk tampilan admin (kode tetap disimpan & diekspor). */
export const PRODUCT_CRITERIA_LABEL = {
  DISKON_BESAR: 'Diskon besar',
  HARGA_MURAH: 'Harga murah',
  HARGA_NORMAL: 'Harga normal',
  RATING_TINGGI_HARGA_NORMAL: 'Rating tinggi, harga normal',
  TERLARIS: 'Terlaris',
  PREMIUM_MAHAL: 'Premium/mahal',
  LAINNYA: 'Lainnya',
};

/** Dashboard admin: rentang grafik harian dan ambang "terlalu cepat" (× median durasi). */
export const DASHBOARD_DAY_OPTIONS = [14, 30];
export const SPEEDER_RATIO = 0.5;
export const QUALITY_LIST_LIMIT = 10;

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
  'Jawaban_Survei',
  'Transaksi_Belanja',
  'Detail_Item_Belanja',
  'Log_Perilaku',
  'Katalog_Ditampilkan',
  'Kamus_Soal',
  'Kamus_Produk',
];

/** Jenis soal (PRD v1.9 §5.3). Nilai jawaban selalu integer 1–6. */
export const QUESTION_TYPE_VALUES = ['LIKERT', 'CHOICE'];
export const QUESTION_TYPE_LABEL = { LIKERT: 'Skala Likert', CHOICE: 'Pilihan ganda' };
/** Huruf opsi pilihan ganda; nomor opsi = indeks + 1 (A=1 … F=6). */
export const CHOICE_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
export const CHOICE_MIN_OPTIONS = 2;
export const OTHER_TEXT_MAX = 200;
export const SECTION_MAX = 100;
export const OPTION_TEXT_MAX = 200;
/** Teks alternatif gambar soal (dibacakan pembaca layar). */
export const IMAGE_ALT_MAX = 200;

/** Pembagian halaman survei (PRD v1.9 §6.3). */
export const PAGINATION_MODE_VALUES = ['SECTION', 'FIXED'];
export const PAGINATION_MODE_LABEL = {
  SECTION: 'Per bagian (bagian panjang dipecah)',
  FIXED: 'Jumlah soal tetap per halaman',
};
export const QUESTIONS_PER_PAGE_VALUES = [5, 10, 15];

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
