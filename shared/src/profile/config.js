/**
 * Konfigurasi profil kecenderungan belanja (PRD v1.19). DRAF interpretasi: pemetaan variabel ke
 * konstruk, tabel pilihan→tag, ambang tingkat, dan selisih "campuran" disusun dari struktur
 * konstruk di jurnal rujukan, bukan angka baku jurnal. Ubah di sini, lalu naikkan versi.
 * Dokumentasi tinjauan: docs/instrumen/pemetaan-konstruk.md.
 */

export const PROFILE_CONFIG_VERSION = 2;

/** Enam kecenderungan penentu tipe pembeli, urutan = prioritas seri terakhir. */
export const TENDENCY_CODES = ['H', 'K', 'S', 'I', 'W', 'P'];

export const TENDENCY_LABEL = {
  H: 'Pemburu harga',
  K: 'Pencari kualitas dan kebutuhan',
  S: 'Pengikut ulasan dan informasi',
  I: 'Pembeli impulsif',
  W: 'Pembeli waspada',
  P: 'Pembeli percaya dan praktis',
};

/** Satu kalimat arti skor tinggi pada kecenderungan itu (teks antarmuka). */
export const TENDENCY_HINT = {
  H: 'Membandingkan harga lintas toko dan peka terhadap selisih harga.',
  K: 'Menimbang mutu produk dan kecocokan dengan kebutuhan.',
  S: 'Mengandalkan ulasan dan pendapat orang lain.',
  I: 'Mudah terdorong membeli karena stok terbatas atau godaan sesaat.',
  W: 'Berhati-hati terhadap risiko dan sering menahan pembayaran.',
  P: 'Percaya pada penjual dan platform, memilih yang praktis.',
};

/** Penjelasan tipe pembeli untuk pembaca awam (maksimal dua kalimat; detail dan rangkuman). */
export const TENDENCY_DESCRIPTION = {
  H: 'Harga jadi pertimbangan utama. Membandingkan beberapa toko sebelum membeli dan mencari yang paling hemat.',
  K: 'Mementingkan mutu dan kegunaan. Membeli karena barangnya memang dibutuhkan, bukan sekadar murah.',
  S: 'Mencari tahu dulu sebelum membeli. Ulasan dan cerita pembeli lain sangat memengaruhi keputusannya.',
  I: 'Mudah tergoda membeli saat itu juga, misalnya karena stok menipis atau promo terbatas.',
  W: 'Berhati-hati sebelum membayar. Memikirkan risiko penipuan atau barang tidak sesuai, dan tidak ragu menunda pembelian.',
  P: 'Percaya pada penjual dan marketplace yang dikenal. Belanja cepat tanpa banyak membandingkan.',
};

/** Variabel yang menyusun tiap kecenderungan (rata-rata skor variabel). */
export const TENDENCY_VARIABLES = {
  H: ['V14', 'V15'],
  K: ['V02', 'V04'],
  S: ['V06'],
  I: ['V03', 'V05'],
  W: ['V13', 'V16'],
  P: ['V10', 'V11', 'V17'],
};

/**
 * 20 variabel instrumen, tiap variabel 1 pilihan ganda. Umumnya 2 butir Likert; pengecualian
 * (konfigurasi versi 2): V06 punya 3 butir (V07_1 dipindah), V07 tinggal 1 butir (V07_3).
 */
export const VARIABLES = [
  {
    code: 'V01',
    label: 'Persepsi nilai harga produk',
    likert: ['V01_2', 'V01_3'],
    choice: 'V01_1',
  },
  { code: 'V02', label: 'Persepsi kualitas produk', likert: ['V02_2', 'V02_3'], choice: 'V02_1' },
  { code: 'V03', label: 'Kelangkaan stok', likert: ['V03_1', 'V03_3'], choice: 'V03_2' },
  {
    code: 'V04',
    label: 'Kebutuhan dan relevansi produk',
    likert: ['V04_2', 'V04_3'],
    choice: 'V04_1',
  },
  { code: 'V05', label: 'Dorongan membeli impulsif', likert: ['V05_1', 'V05_2'], choice: 'V05_3' },
  {
    code: 'V06',
    label: 'Informasi dan pendapat orang lain',
    // V07_1 (versi 2) kini bertanya soal pengalaman pembeli lain: dipindah ke sini.
    likert: ['V06_1', 'V06_2', 'V07_1'],
    choice: 'V06_3',
  },
  {
    code: 'V07',
    label: 'Interaktivitas pembawa siaran',
    likert: ['V07_3'],
    choice: 'V07_2',
  },
  { code: 'V08', label: 'Visualisasi produk', likert: ['V08_2', 'V08_3'], choice: 'V08_1' },
  { code: 'V09', label: 'Hiburan belanja online', likert: ['V09_2', 'V09_3'], choice: 'V09_1' },
  { code: 'V10', label: 'Kepercayaan kognitif', likert: ['V10_2', 'V10_3'], choice: 'V10_1' },
  { code: 'V11', label: 'Kepercayaan afektif', likert: ['V11_1', 'V11_3'], choice: 'V11_2' },
  { code: 'V12', label: 'Bertahan menonton siaran', likert: ['V12_1', 'V12_3'], choice: 'V12_2' },
  { code: 'V13', label: 'Pengabaian keranjang', likert: ['V13_1', 'V13_3'], choice: 'V13_2' },
  {
    code: 'V14',
    label: 'Perbandingan harga lintas platform',
    likert: ['V14_2', 'V14_3'],
    choice: 'V14_1',
  },
  { code: 'V15', label: 'Sensitivitas harga', likert: ['V15_1', 'V15_3'], choice: 'V15_2' },
  {
    code: 'V16',
    label: 'Persepsi risiko belanja online dan media sosial',
    likert: ['V16_1', 'V16_2'],
    choice: 'V16_3',
  },
  {
    code: 'V17',
    label: 'Kepercayaan pada marketplace',
    likert: ['V17_1', 'V17_3'],
    choice: 'V17_2',
  },
  { code: 'V18', label: 'Pengalaman pelanggan', likert: ['V18_1', 'V18_3'], choice: 'V18_2' },
  { code: 'V19', label: 'Kepuasan', likert: ['V19_1', 'V19_2'], choice: 'V19_3' },
  {
    code: 'V20',
    label: 'Loyalitas dan niat beli ulang',
    likert: ['V20_1', 'V20_3'],
    choice: 'V20_2',
  },
];

/**
 * Tag opsi A-E (indeks 0-4) pada 10 soal pilihan ganda gaya keputusan. Opsi F (nomor 6) adalah
 * "lain": tidak ber-tag, teks bebas disimpan terpisah.
 */
export const CHOICE_TAGS = {
  V01_1: ['H', 'K', 'H', 'S', 'K'],
  V02_1: ['K', 'K', 'S', 'K', 'S'],
  V14_1: ['I', 'H', 'S', 'W', 'W'],
  V15_2: ['H', 'S', 'P', 'P', 'W'],
  V04_1: ['K', 'K', 'W', 'H', 'I'],
  V03_2: ['I', 'W', 'H', 'K', 'W'],
  V05_3: ['I', 'W', 'W', 'H', 'K'],
  V06_3: ['P', 'K', 'S', 'W', 'W'],
  V13_2: ['H', 'H', 'H', 'W', 'K'],
  V16_3: ['W', 'S', 'W', 'W', 'P'],
};

/** Soal pilihan ganda tanpa tag: tampil sebagai prioritas responden. */
export const PRIORITY_QUESTIONS = [
  'V07_2',
  'V08_1',
  'V09_1',
  'V12_2',
  'V10_1',
  'V11_2',
  'V17_2',
  'V18_2',
  'V19_3',
  'V20_2',
];

/** Tingkat skor 0-100: sepertiga skala. */
export const LEVEL_LOW_BELOW = 100 / 3;
export const LEVEL_HIGH_FROM = 200 / 3;
export const LEVEL_LABEL = { LOW: 'Rendah', MID: 'Sedang', HIGH: 'Tinggi' };

/** Selisih skor (poin) di bawah ini antara peringkat 1 dan 2 = tipe "Campuran". */
export const MIXED_MARGIN = 5;

/** Kelompok usia dashboard (batas bawah inklusif). */
export const AGE_BANDS = [
  { key: 'LT_20', label: '<20', from: 0 },
  { key: '20_24', label: '20-24', from: 20 },
  { key: '25_29', label: '25-29', from: 25 },
  { key: '30_39', label: '30-39', from: 30 },
  { key: 'GTE_40', label: '40+', from: 40 },
];
export const AGE_BAND_KEYS = AGE_BANDS.map((b) => b.key);

/** Kelompok dengan responden kurang dari ini diberi label "sampel kecil". */
export const SMALL_GROUP_N = 5;
/** Mutu skala (α) hanya dihitung bila responden lengkap minimal sebanyak ini. */
export const RELIABILITY_MIN_N = 30;
/** Ambang α dari jurnal rujukan (Chang, Hipólito, Rahman: ≥ 0,7). */
export const RELIABILITY_THRESHOLD = 0.7;
