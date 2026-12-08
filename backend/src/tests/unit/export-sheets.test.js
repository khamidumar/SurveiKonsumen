import { describe, expect, it } from 'vitest';

import {
  answerHeaders,
  dataRespondenRow,
  detailItemRows,
  jawabanRow,
  kamusSoalRow,
  katalogRows,
  logRow,
  SHEET_HEADERS,
  transaksiRow,
  yesNo,
} from '../../lib/excel/export-sheets.js';
import { csvCell, csvLine } from '../../lib/excel/export-writer.js';

const respondent = {
  seq: 42,
  nama: '@Budi',
  tanggalLahir: '1999-05-01',
  usia: 27,
  pendapatan: 'LT_1JT',
  paylater: 'TIDAK_TAHU',
  status: 'COMPLETED',
  startedAt: new Date('2026-01-01T00:00:00Z'),
  surveyStartedAt: new Date('2026-01-01T00:01:00Z'),
  surveyDoneAt: new Date('2026-01-01T00:06:00Z'),
  shoppingStartAt: new Date('2026-01-01T00:07:00Z'),
  finishedAt: new Date('2026-01-01T00:10:30Z'),
  attentionPassed: false,
  dupFlag: true,
};

describe('baris ekspor', () => {
  it('Data_Responden: ID R-00042, waktu WIB, durasi menit, Ya/Tidak, teks aman', () => {
    expect(dataRespondenRow(respondent)).toEqual([
      'R-00042',
      "'@Budi",
      '1999-05-01',
      27,
      '< Rp1 juta',
      'Belum mengetahui atau memahami layanan PayLater.',
      'COMPLETED',
      '2026-01-01 07:00:00',
      '2026-01-01 07:06:00',
      '2026-01-01 07:10:30',
      10.5,
      5,
      3.5,
      'Tidak',
      'Ya',
    ]);
  });

  it('Jawaban_Survei: nilai mentah per kode, kosong bila tidak dijawab', () => {
    expect(
      jawabanRow(
        'R-1',
        [{ code: 'Q01' }, { code: 'Q02' }, { code: 'Q03' }],
        [
          { code: 'Q03', type: 'LIKERT', value: 6 },
          { code: 'Q01', type: 'LIKERT', value: 1 },
        ],
      ),
    ).toEqual(['R-1', 1, null, 6]);
  });

  it('Jawaban_Survei: pilihan ganda = huruf, kolom _Lain aman formula injection', () => {
    const columns = [
      { code: 'V01_1', hasOther: true },
      { code: 'V15_1' },
      { code: 'V02_1', hasOther: true },
    ];
    expect(answerHeaders(columns)).toEqual([
      'ID_Responden',
      'Soal_V01_1',
      'Soal_V01_1_Lain',
      'Soal_V15_1',
      'Soal_V02_1',
      'Soal_V02_1_Lain',
    ]);
    expect(
      jawabanRow('R-2', columns, [
        { code: 'V01_1', type: 'CHOICE', value: 6, otherText: '=HYPERLINK("x")' },
        { code: 'V15_1', type: 'LIKERT', value: 4, otherText: null },
        { code: 'V02_1', type: 'CHOICE', value: 2, otherText: null },
      ]),
    ).toEqual(['R-2', 'F', '\'=HYPERLINK("x")', 4, 'B', null]);
  });

  it('Kamus_Soal memuat jenis, bagian, opsi A–F, dan huruf opsi lain', () => {
    const row = kamusSoalRow({
      code: 'V01_1',
      version: 1,
      type: 'CHOICE',
      section: 'Bagian A',
      text: 'Teks',
      labels: null,
      options: ['Satu', 'Dua', 'Lainnya'],
      otherOption: 3,
      isReverseCoded: false,
      isAttentionCheck: false,
      expectedValue: null,
      isActive: true,
    });
    expect(row).toHaveLength(SHEET_HEADERS.Kamus_Soal.length);
    expect(row.slice(0, 5)).toEqual(['V01_1', 1, 'Pilihan ganda', 'Bagian A', 'Teks']);
    expect(row.slice(-9, -2)).toEqual(['Satu', 'Dua', 'Lainnya', null, null, null, 'C']);
    expect(row.slice(-2)).toEqual([null, null]);
  });

  it('Kamus_Soal menulis path gambar dan teks alternatifnya (aman formula)', () => {
    const row = kamusSoalRow({
      code: 'V03_1',
      version: 2,
      type: 'LIKERT',
      text: 'Teks',
      labels: {},
      imageUrl: '/uploads/abc123.jpg',
      imageAlt: '=Foto etalase',
    });
    expect(SHEET_HEADERS.Kamus_Soal.slice(-2)).toEqual(['Gambar', 'Gambar_Alt']);
    expect(row.slice(-2)).toEqual(['/uploads/abc123.jpg', "'=Foto etalase"]);
  });

  it('Transaksi tanpa order tetap mencatat notifikasi saldo kurang', () => {
    expect(transaksiRow('R-1', null, 3)).toEqual([
      'R-1',
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      3,
    ]);
  });

  it('Katalog: Dibeli & Dilihat_Detail selalu Ya/Tidak; nilai dari snapshot', () => {
    const displays = [
      {
        productId: 'a',
        position: 1,
        snapshot: { kode: '=A', hargaNormal: 1000, hargaDiskon: null },
      },
      {
        productId: 'b',
        position: 2,
        snapshot: { kode: 'B', hargaNormal: 2000, hargaDiskon: 1500 },
      },
    ];
    const order = { items: [{ productId: 'a', nama: 'A', qty: 1 }] };
    const rows = katalogRows('R-1', displays, [{ productId: 'b' }], order);
    expect(rows[0]).toEqual(['R-1', 1, "'=A", '', '', 1000, null, 'Tidak', 'Ya']);
    expect(rows[1].slice(5)).toEqual([2000, 1500, 'Ya', 'Tidak']);
    expect(detailItemRows('R-1', null)).toEqual([]);
  });

  it('Log: kode produk terisi; meta JSON aman formula', () => {
    const row = logRow({
      seq: 7,
      serverTs: new Date('2026-01-01T17:00:00Z'),
      type: 'CATEGORY_FILTER',
      kodeProduk: 'P1',
      qty: null,
      durationMs: null,
      meta: { kategori: '-x' },
    });
    expect(row).toEqual([
      'R-00007',
      '2026-01-02 00:00:00',
      'CATEGORY_FILTER',
      'P1',
      null,
      null,
      '{"kategori":"-x"}',
    ]);
    expect(yesNo(null)).toBeNull();
  });
});

describe('CSV', () => {
  it('mengutip koma, kutip ganda, dan baris baru; null kosong', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('kata "x"')).toBe('"kata ""x"""');
    expect(csvCell('a\nb')).toBe('"a\nb"');
    expect(csvCell(null)).toBe('');
    expect(csvCell(12)).toBe('12');
    expect(csvLine(['a', null, 3])).toBe('a,,3\r\n');
  });
});
