import {
  CHOICE_TAGS,
  LEVEL_HIGH_FROM,
  LEVEL_LOW_BELOW,
  MIXED_MARGIN,
} from '@survei/shared/profile/config.js';

/** Sheet "Cara_Membaca": pasangan label dan penjelasan, per bagian. */
const limit = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

export const READING_SECTIONS = [
  {
    title: 'Yang perlu diketahui lebih dulu',
    rows: [
      [
        'Dari jurnal',
        'Konsep dasar: perbandingan harga, orientasi kualitas, pengaruh ulasan, pembelian impulsif, risiko, dan kepercayaan.',
      ],
      [
        'Rancangan aplikasi',
        'Pengelompokan menjadi 6 kecenderungan, pemilihan soal, batas Rendah/Sedang/Tinggi, dan aturan "Campuran". Ini bukan angka baku dari jurnal dan masih draf untuk ditinjau peneliti.',
      ],
      [
        'Arti hasil',
        'Pola jawaban yang dilaporkan responden sendiri pada soal skenario. Bukan diagnosis dan bukan catatan perilaku belanja sebenarnya.',
      ],
    ],
  },
  {
    title: 'Cara skor dihitung',
    rows: [
      [
        '1. Skor per variabel',
        'Rata-rata jawaban skala 1-6 diubah ke 0-100: (rata-rata − 1) ÷ 5 × 100.',
      ],
      ['2. Skor kecenderungan', 'Rata-rata skor variabel penyusunnya.'],
      [
        '3. Tingkat',
        `Rendah: di bawah ${limit(LEVEL_LOW_BELOW)}. Sedang: ${limit(LEVEL_LOW_BELOW)} sampai di bawah ${limit(LEVEL_HIGH_FROM)}. Tinggi: ${limit(LEVEL_HIGH_FROM)} ke atas.`,
      ],
      [
        '4. Tipe pembeli',
        `Kecenderungan dengan skor tertinggi. Bila selisih dengan peringkat kedua kurang dari ${MIXED_MARGIN} poin, ditulis "Campuran".`,
      ],
      [
        '5. Pola pilihan ganda',
        `${Object.keys(CHOICE_TAGS).length} soal pilihan ganda dipakai untuk memeriksa apakah pilihan responden searah dengan tipenya. Tidak mengubah skor.`,
      ],
      ['Contoh', 'Rata-rata jawaban 4,5 menjadi (4,5 − 1) ÷ 5 × 100 = 70, yaitu tingkat Tinggi.'],
    ],
  },
  {
    title: 'Arti "Dukungan jurnal" (penilaian aplikasi)',
    rows: [
      ['Kuat', 'Beberapa artikel meneliti langsung perilaku yang dimaksud.'],
      ['Sedang', 'Sebagian arti didukung langsung, sebagian lagi tafsiran.'],
      [
        'Terbatas',
        'Hanya sedikit artikel, atau perilakunya diteliti sebagai bagian dari topik lain.',
      ],
    ],
  },
];
