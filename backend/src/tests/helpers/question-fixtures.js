/**
 * 10 soal Likert untuk tes integrasi mekanika survei (autosave, submit, attention check Q09 = 4,
 * versi soal). Terpisah dari instrumen 60 soal agar tes mekanika tetap kecil dan stabil.
 */
export const TEST_QUESTIONS = [
  {
    code: 'Q01',
    text: 'Saya membandingkan harga di beberapa toko sebelum membeli di marketplace.',
    order: 1,
  },
  {
    code: 'Q02',
    text: 'Potongan harga (diskon) sangat memengaruhi keputusan saya untuk membeli.',
    order: 2,
  },
  {
    code: 'Q03',
    text: 'Saya lebih percaya pada produk yang memiliki rating bintang tinggi.',
    order: 3,
  },
  {
    code: 'Q04',
    text: 'Jumlah produk terjual yang banyak membuat saya lebih yakin untuk membeli.',
    order: 4,
  },
  {
    code: 'Q05',
    text: 'Saya bersedia membayar lebih mahal demi kualitas yang lebih baik.',
    order: 5,
  },
  {
    code: 'Q06',
    text: 'Saya membaca ulasan pembeli lain sebelum menyelesaikan pembelian.',
    order: 6,
  },
  {
    code: 'Q07',
    text: 'Saya sering membeli barang yang tidak direncanakan karena ada promo.',
    order: 7,
  },
  {
    code: 'Q08',
    text: 'Saya merasa puas dengan pengalaman berbelanja di marketplace.',
    order: 8,
  },
  {
    code: 'Q09',
    text: 'Untuk memastikan Anda membaca dengan teliti, pilih angka 4 pada pertanyaan ini.',
    order: 9,
    isAttentionCheck: true,
    expectedValue: 4,
  },
  {
    code: 'Q10',
    text: 'Saya jarang memperhatikan harga saat berbelanja online.',
    order: 10,
    isReverseCoded: true,
  },
];
