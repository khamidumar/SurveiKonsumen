import { describe, expect, it } from 'vitest';

import {
  dataRespondenRow,
  detailItemRows,
  jawabanRow,
  katalogRows,
  logRow,
  transaksiRow,
  yesNo,
} from '../../lib/excel/export-sheets.js';
import { csvCell, csvLine } from '../../lib/excel/export-writer.js';

const respondent = {
  seq: 42,
  nama: '@Budi',
  tanggalLahir: '1999-05-01',
  usia: 27,
  gender: 'LAKI_LAKI',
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
      'LAKI_LAKI',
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

  it('Jawaban_Likert: nilai mentah per kode, kosong bila tidak dijawab', () => {
    expect(
      jawabanRow(
        'R-1',
        ['Q01', 'Q02', 'Q03'],
        [
          { code: 'Q03', value: 6 },
          { code: 'Q01', value: 1 },
        ],
      ),
    ).toEqual(['R-1', 1, null, 6]);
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
        isDominant: true,
        snapshot: { kode: '=A', hargaNormal: 1000, hargaDiskon: null },
      },
      {
        productId: 'b',
        position: 2,
        isDominant: false,
        snapshot: { kode: 'B', hargaNormal: 2000, hargaDiskon: 1500 },
      },
    ];
    const order = { items: [{ productId: 'a', nama: 'A', qty: 1 }] };
    const rows = katalogRows('R-1', displays, [{ productId: 'b' }], order);
    expect(rows[0]).toEqual(['R-1', 1, "'=A", '', '', '', 'Ya', 1000, null, 'Tidak', 'Ya']);
    expect(rows[1].slice(6)).toEqual(['Tidak', 2000, 1500, 'Ya', 'Tidak']);
    expect(detailItemRows('R-1', null, displays)).toEqual([]);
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
