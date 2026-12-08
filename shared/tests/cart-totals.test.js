import { describe, expect, it } from 'vitest';

import { cartTotals } from '../src/cart-totals.js';

describe('cartTotals', () => {
  it('keranjang kosong = semua 0', () => {
    expect(cartTotals([])).toEqual({
      totalBarang: 0,
      totalOngkir: 0,
      totalBelanja: 0,
      jumlahItem: 0,
    });
  });

  it('ongkir ditagih sekali per produk, qty tidak menggandakan ongkir', () => {
    const items = [
      { hargaSatuan: 50000, qty: 3, ongkir: 12000 },
      { hargaSatuan: 20000, qty: 1, ongkir: 0 },
    ];
    expect(cartTotals(items)).toEqual({
      totalBarang: 170000,
      totalOngkir: 12000,
      totalBelanja: 182000,
      jumlahItem: 4,
    });
  });

  it('ongkir yang tidak ada dibaca 0', () => {
    expect(cartTotals([{ hargaSatuan: 10000, qty: 2 }]).totalBelanja).toBe(20000);
  });
});
