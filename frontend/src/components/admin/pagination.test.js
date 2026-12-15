import { describe, expect, it } from 'vitest';

import { GAP, pageItems, rangeLabel } from './pagination.js';

describe('pageItems', () => {
  it('menampilkan semua angka bila halaman sedikit', () => {
    expect(pageItems(1, 1)).toEqual([1]);
    expect(pageItems(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('memberi penanda di tengah untuk daftar panjang', () => {
    expect(pageItems(7, 13)).toEqual([1, GAP, 6, 7, 8, GAP, 13]);
  });

  it('celah satu halaman ditulis angkanya, bukan penanda', () => {
    expect(pageItems(4, 13)).toEqual([1, 2, 3, 4, 5, GAP, 13]);
    expect(pageItems(10, 13)).toEqual([1, GAP, 9, 10, 11, 12, 13]);
  });

  it('dekat tepi tetap memuat halaman pertama dan terakhir tanpa penanda ganda', () => {
    expect(pageItems(1, 13)).toEqual([1, 2, 3, 4, GAP, 13]);
    expect(pageItems(13, 13)).toEqual([1, GAP, 10, 11, 12, 13]);
  });

  it('halaman di luar batas dirapatkan ke rentang yang sah', () => {
    expect(pageItems(99, 13)).toEqual(pageItems(13, 13));
    expect(pageItems(0, 13)).toEqual(pageItems(1, 13));
  });

  it('tidak pernah menaruh dua penanda berurutan atau angka ganda', () => {
    for (let total = 1; total <= 40; total += 1) {
      for (let page = 1; page <= total; page += 1) {
        const items = pageItems(page, total);
        const numbers = items.filter((n) => n !== GAP);
        expect(new Set(numbers).size).toBe(numbers.length);
        expect(numbers).toContain(page);
        expect(numbers[0]).toBe(1);
        expect(numbers.at(-1)).toBe(total);
        items.forEach((item, i) => {
          if (item === GAP) expect(items[i - 1]).not.toBe(GAP);
        });
      }
    }
  });
});

describe('rangeLabel', () => {
  it('menghitung rentang baris halaman', () => {
    expect(rangeLabel({ page: 1, pageSize: 20, total: 245, unit: 'responden' })).toBe(
      '1-20 dari 245 responden',
    );
    expect(rangeLabel({ page: 13, pageSize: 20, total: 245, unit: 'responden' })).toBe(
      '241-245 dari 245 responden',
    );
  });

  it('satu baris tidak ditulis sebagai rentang', () => {
    expect(rangeLabel({ page: 1, pageSize: 20, total: 1, unit: 'responden' })).toBe(
      '1 dari 1 responden',
    );
  });

  it('kosong', () => {
    expect(rangeLabel({ page: 1, pageSize: 20, total: 0, unit: 'produk' })).toBe('0 produk');
  });

  it('ribuan memakai pemisah Indonesia', () => {
    expect(rangeLabel({ page: 1, pageSize: 20, total: 1500, unit: 'produk' })).toBe(
      '1-20 dari 1.500 produk',
    );
  });
});
