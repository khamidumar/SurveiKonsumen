import { describe, expect, it } from 'vitest';

import { computeDominantCriteria, computeDominantKategori } from '../../lib/order-dominance.js';

describe('BR-10 kriteria/kategori dominan', () => {
  it('qty terbanyak menang', () => {
    const items = [
      { kriteria: 'HARGA_MURAH', kategori: 'Fashion', qty: 2, subtotal: 100000 },
      { kriteria: 'DISKON_BESAR', kategori: 'Elektronik', qty: 5, subtotal: 50000 },
    ];
    expect(computeDominantCriteria(items)).toBe('DISKON_BESAR');
    expect(computeDominantKategori(items)).toBe('Elektronik');
  });

  it('qty dijumlah per kunci sebelum dibandingkan', () => {
    const items = [
      { kriteria: 'TERLARIS', kategori: 'A', qty: 2, subtotal: 10 },
      { kriteria: 'TERLARIS', kategori: 'A', qty: 2, subtotal: 10 },
      { kriteria: 'DISKON_BESAR', kategori: 'B', qty: 3, subtotal: 999 },
    ];
    expect(computeDominantCriteria(items)).toBe('TERLARIS');
  });

  it('seri qty → nilai Rupiah lebih besar', () => {
    const items = [
      { kriteria: 'HARGA_MURAH', kategori: 'Aksesoris', qty: 2, subtotal: 200000 },
      { kriteria: 'DISKON_BESAR', kategori: 'Fashion', qty: 2, subtotal: 150000 },
    ];
    expect(computeDominantCriteria(items)).toBe('HARGA_MURAH');
    expect(computeDominantKategori(items)).toBe('Aksesoris');
  });

  it('seri qty dan Rupiah → alfabet', () => {
    const items = [
      { kriteria: 'TERLARIS', kategori: 'Zebra', qty: 1, subtotal: 100000 },
      { kriteria: 'DISKON_BESAR', kategori: 'Alpha', qty: 1, subtotal: 100000 },
    ];
    expect(computeDominantCriteria(items)).toBe('DISKON_BESAR');
    expect(computeDominantKategori(items)).toBe('Alpha');
  });

  it('kosong → null', () => {
    expect(computeDominantCriteria([])).toBeNull();
    expect(computeDominantKategori([])).toBeNull();
  });
});
