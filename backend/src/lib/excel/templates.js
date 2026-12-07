import { PRODUCT_CRITERIA_VALUES } from '@survei/shared/constants.js';
import { PRODUCT_IMPORT_HEADERS } from '@survei/shared/validators/product-import.js';
import { QUESTION_IMPORT_HEADERS } from '@survei/shared/validators/question-import.js';
import ExcelJS from 'exceljs';

function buildTemplate({ sheetName, headers, example, guideWidth, guideRows }) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheetName);
  ws.columns = headers.map((h) => ({ header: h, key: h, width: Math.max(14, h.length + 2) }));
  ws.addRow(example);
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: 'frozen', ySplit: 1 }];

  const guide = wb.addWorksheet('Petunjuk');
  guide.columns = [
    { header: 'kolom', key: 'kolom', width: 22 },
    { header: 'wajib', key: 'wajib', width: 10 },
    { header: 'keterangan', key: 'keterangan', width: guideWidth },
  ];
  guide.getRow(1).font = { bold: true };
  for (const [kolom, wajib, keterangan] of guideRows) guide.addRow({ kolom, wajib, keterangan });
  return wb.xlsx.writeBuffer();
}

export function productTemplateBuffer() {
  return buildTemplate({
    sheetName: 'Produk',
    headers: PRODUCT_IMPORT_HEADERS,
    example: {
      kode_produk: 'PRD-001',
      grup: 'Kamera',
      nama: 'Contoh Produk Kamera',
      kategori: 'Elektronik',
      tag_gender: 'UNISEX',
      harga_normal: 150000,
      harga_diskon: 120000,
      rating: 4.5,
      jumlah_terjual: 250,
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
      ['tag_gender', 'Ya', 'PRIA / WANITA / UNISEX (case-insensitive).'],
      ['harga_normal', 'Ya', 'Bilangan bulat Rupiah > 0 (tanpa titik/koma).'],
      [
        'harga_diskon',
        'Tidak',
        'Bilangan bulat Rupiah, harus < harga_normal. Kosongkan jika tidak diskon.',
      ],
      ['rating', 'Ya', 'Angka 0.0 - 5.0 (maks 1 desimal).'],
      ['jumlah_terjual', 'Ya', 'Bilangan bulat >= 0.'],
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

export function questionTemplateBuffer() {
  return buildTemplate({
    sheetName: 'Soal',
    headers: QUESTION_IMPORT_HEADERS,
    example: {
      kode_soal: 'Q01',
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
    guideWidth: 90,
    guideRows: [
      [
        'kode_soal',
        'Tidak',
        'Opsional. Jika kosong, sistem memberi kode otomatis berikutnya. Jika terisi dan kode sudah ada: update/versi baru.',
      ],
      ['teks_soal', 'Ya', 'Teks pernyataan soal (maks 500 karakter).'],
      ['label_1..label_6', 'Tidak', 'Label skala 1-6 (opsional).'],
      ['reverse_coded', 'Tidak', 'ya/tidak (default tidak).'],
      ['attention_check', 'Tidak', 'ya/tidak (default tidak).'],
      ['nilai_diharapkan', 'Kondisional', 'Wajib integer 1-6 bila attention_check=ya.'],
      ['aktif', 'Tidak', 'ya/tidak (default ya).'],
      [
        'catatan',
        '-',
        'Urutan soal mengikuti urutan baris file. Soal baru ditambah di akhir. Soal yang tidak ada di file TIDAK dihapus/dinonaktifkan. Jika teks soal berjawaban berubah, dibuat versi baru (jawaban lama aman).',
      ],
    ],
  });
}
