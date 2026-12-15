import { CHOICE_TAGS, TENDENCY_CODES, TENDENCY_LABEL } from '@survei/shared/profile/config.js';
import { describe, expect, it } from 'vitest';

import { GUIDE, REFERENCES } from '../../lib/excel/guide-content.js';
import { buildGuideWorkbook } from '../../lib/excel/guide-workbook.js';

const SHEETS = [
  'Cara_Membaca',
  'Ringkasan_6_Tipe',
  '1_Pemburu_harga',
  '2_Kualitas_kebutuhan',
  '3_Ulasan_informasi',
  '4_Impulsif',
  '5_Waspada',
  '6_Percaya_praktis',
  'Daftar_Pustaka',
];

const textOf = (sheet) => {
  const values = [];
  sheet.eachRow((row) => row.eachCell((cell) => values.push(String(cell.value))));
  return values.join('\n');
};

describe('isi panduan kecenderungan', () => {
  it('setiap kecenderungan punya dukungan, sumber berhalaman, dan tafsiran', () => {
    expect(Object.keys(GUIDE)).toEqual(TENDENCY_CODES);
    for (const code of TENDENCY_CODES) {
      expect(['Kuat', 'Sedang', 'Terbatas']).toContain(GUIDE[code].strength);
      expect(GUIDE[code].note).not.toBe('');
      expect(GUIDE[code].sources.length).toBeGreaterThan(0);
      for (const [, pages] of GUIDE[code].sources) expect(pages).toMatch(/^\d+([-, ]+\d+)*$/);
    }
  });

  it('setiap sitasi ada di daftar pustaka, dan tiap pustaka dikutip', () => {
    const cited = new Set(Object.values(GUIDE).flatMap((g) => g.sources.map(([ref]) => ref)));
    const keys = REFERENCES.map((r) => r.cite);
    expect([...cited].sort()).toEqual([...keys].sort());
  });

  it('tanpa em dash', () => {
    expect(JSON.stringify([GUIDE, REFERENCES])).not.toContain('—');
  });
});

describe('buildGuideWorkbook', () => {
  const questions = new Map([['V14_2', 'Pernyataan contoh V14_2']]);
  const workbook = buildGuideWorkbook({ questions });

  it('9 sheet berurutan', () => {
    expect(workbook.worksheets.map((s) => s.name)).toEqual(SHEETS);
  });

  it('ringkasan memuat keenam nama', () => {
    const text = textOf(workbook.getWorksheet('Ringkasan_6_Tipe'));
    for (const code of TENDENCY_CODES) expect(text).toContain(TENDENCY_LABEL[code]);
  });

  it('sheet kecenderungan memuat soal skala penyusunnya; soal yang tidak ada ditandai', () => {
    const text = textOf(workbook.getWorksheet('1_Pemburu_harga'));
    expect(text).toContain('Pernyataan contoh V14_2');
    expect(text).toContain('V15_3');
    expect(text).toContain('Soal tidak aktif');
    expect(Object.keys(CHOICE_TAGS)).not.toHaveLength(0);
  });
});
