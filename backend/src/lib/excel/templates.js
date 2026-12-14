import { PRODUCT_CRITERIA_VALUES } from '@survei/shared/constants.js';
import { PRODUCT_IMPORT_HEADERS } from '@survei/shared/validators/product-import.js';
import { QUESTION_IMPORT_HEADERS } from '@survei/shared/validators/question-import.js';
import ExcelJS from 'exceljs';

/** Sheet `Petunjuk`: kolom, wajib, keterangan. Dipakai bersama oleh semua template impor. */
export function addGuideSheet(wb, guideRows, guideWidth) {
  const guide = wb.addWorksheet('Petunjuk');
  guide.columns = [
    { header: 'kolom', key: 'kolom', width: 22 },
    { header: 'wajib', key: 'wajib', width: 10 },
    { header: 'keterangan', key: 'keterangan', width: guideWidth },
  ];
  guide.getRow(1).font = { bold: true };
  guide.getColumn('keterangan').alignment = { wrapText: true, vertical: 'top' };
  for (const [kolom, wajib, keterangan] of guideRows) guide.addRow({ kolom, wajib, keterangan });
  return guide;
}

function buildTemplate({ sheetName, headers, example, guideWidth, guideRows }) {
  const examples = Array.isArray(example) ? example : [example];
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheetName);
  ws.columns = headers.map((h) => ({ header: h, key: h, width: Math.max(14, h.length + 2) }));
  for (const row of examples) ws.addRow(row);
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: 'frozen', ySplit: 1 }];

  addGuideSheet(wb, guideRows, guideWidth);
  return wb.xlsx.writeBuffer();
}

export function productTemplateBuffer() {
  return buildTemplate({
    sheetName: 'Produk',
    headers: PRODUCT_IMPORT_HEADERS,
    example: {
      kode_produk: 'PRD-001',
      grup: 'KAMPAS-REM',
      nama: 'Contoh Kampas Rem Depan',
      kategori: 'Pengereman',
      harga_normal: 150000,
      harga_diskon: 120000,
      rating: 4.5,
      jumlah_terjual: 250,
      ongkir: 12000,
      tipe_kriteria: 'DISKON_BESAR',
      foto_url: '',
      deskripsi: 'Contoh deskripsi produk',
      aktif: 'ya',
    },
    guideWidth: 80,
    guideRows: [
      ['kode_produk', 'Ya', 'Unik. Huruf/angka/_/-. Dipakai sebagai kunci upsert.'],
      ['grup', 'Ya', 'Nama grup produk (untuk analisis produk-sama-beda-penawaran).'],
      ['nama', 'Ya', 'Nama produk.'],
      ['kategori', 'Ya', 'Kategori produk.'],
      ['harga_normal', 'Ya', 'Bilangan bulat Rupiah > 0 (tanpa titik/koma).'],
      [
        'harga_diskon',
        'Tidak',
        'Bilangan bulat Rupiah, harus < harga_normal. Kosongkan jika tidak diskon.',
      ],
      ['rating', 'Ya', 'Angka 0.0 - 5.0 (maks 1 desimal).'],
      ['jumlah_terjual', 'Ya', 'Bilangan bulat >= 0.'],
      [
        'ongkir',
        'Tidak',
        'Ongkos kirim Rupiah, bilangan bulat >= 0. Isi 0 atau kosongkan untuk gratis ongkir. Ditagih sekali per produk di keranjang.',
      ],
      ['tipe_kriteria', 'Ya', `Salah satu: ${PRODUCT_CRITERIA_VALUES.join(', ')}`],
      [
        'foto_url',
        'Tidak',
        'URL https referensi (opsional). Hanya dipakai bila produk belum punya foto upload. Link Google Drive/halaman biasa BUKAN gambar langsung dan tidak dijamin permanen.',
      ],
      ['deskripsi', 'Tidak', 'Deskripsi singkat (opsional).'],
      ['aktif', 'Tidak', 'ya/tidak (default ya).'],
    ],
  });
}

/** Petunjuk kolom impor soal: dipakai template unduhan dan berkas instrumen 60 soal. */
export const QUESTION_GUIDE_ROWS = [
  [
    'kode_soal',
    'Tidak',
    'Opsional. Jika kosong, sistem memberi kode otomatis berikutnya. Jika terisi dan kode sudah ada: update/versi baru.',
  ],
  ['jenis', 'Tidak', 'likert/pilihan (default likert).'],
  [
    'bagian',
    'Tidak',
    'Judul bagian (maks 100 karakter). Soal berurutan dengan bagian sama tampil sebagai satu kelompok halaman.',
  ],
  ['teks_soal', 'Ya', 'Teks pernyataan/pertanyaan soal (maks 500 karakter).'],
  ['label_1..label_6', 'Tidak', 'Label skala 1-6 untuk soal likert (opsional).'],
  [
    'opsi_a..opsi_f',
    'Kondisional',
    'Wajib untuk jenis pilihan: minimal 2 opsi, diisi berurutan mulai opsi_a (maks 200 karakter).',
  ],
  [
    'opsi_lain',
    'Tidak',
    'Huruf opsi "lainnya" (A-F). Responden yang memilihnya wajib mengisi teks (maks 200 karakter).',
  ],
  ['reverse_coded', 'Tidak', 'ya/tidak (default tidak). Hanya untuk likert.'],
  ['attention_check', 'Tidak', 'ya/tidak (default tidak). Hanya untuk likert.'],
  ['nilai_diharapkan', 'Kondisional', 'Wajib integer 1-6 bila attention_check=ya.'],
  ['aktif', 'Tidak', 'ya/tidak (default ya).'],
  [
    'catatan',
    '-',
    'Urutan soal mengikuti urutan baris file. Soal baru ditambah di akhir. Soal yang tidak ada di file TIDAK dihapus/dinonaktifkan. Jika teks, jenis, atau opsi soal berjawaban berubah, dibuat versi baru (jawaban lama aman).',
  ],
];

export function questionTemplateBuffer() {
  return buildTemplate({
    sheetName: 'Soal',
    headers: QUESTION_IMPORT_HEADERS,
    example: [
      {
        kode_soal: 'Q01',
        jenis: 'likert',
        bagian: 'Bagian A: Persepsi Produk dan Harga',
        teks_soal: 'Saya mempertimbangkan harga sebelum membeli.',
        label_1: 'Sangat tidak setuju',
        label_2: 'Tidak setuju',
        label_3: 'Agak tidak setuju',
        label_4: 'Agak setuju',
        label_5: 'Setuju',
        label_6: 'Sangat setuju',
        reverse_coded: 'tidak',
        attention_check: 'tidak',
        nilai_diharapkan: '',
        aktif: 'ya',
      },
      {
        kode_soal: 'Q02',
        jenis: 'pilihan',
        bagian: 'Bagian A: Persepsi Produk dan Harga',
        teks_soal: 'Apa yang paling Anda perhatikan saat melihat harga?',
        reverse_coded: 'tidak',
        attention_check: 'tidak',
        aktif: 'ya',
        opsi_a: 'Harga setelah diskon',
        opsi_b: 'Besarnya potongan',
        opsi_c: 'Ongkos kirim',
        opsi_d: 'Lainnya',
        opsi_lain: 'D',
      },
    ],
    guideWidth: 90,
    guideRows: QUESTION_GUIDE_ROWS,
  });
}
