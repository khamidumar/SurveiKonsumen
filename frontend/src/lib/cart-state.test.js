import { describe, expect, it } from 'vitest';

import { categoriesOf, qtyOf, starText, withQty } from './cart-state.js';

const cart = {
  items: [
    {
      productId: 'a',
      nama: 'A',
      kode: 'A',
      fotoUrl: null,
      hargaSatuan: 1000,
      qty: 2,
      subtotal: 2000,
      addSeq: 1,
    },
  ],
  saldoAwal: 10000,
  totalBelanja: 2000,
  sisaSaldo: 8000,
  jumlahItem: 2,
  maxQtyPerProduct: 5,
};
const productB = { id: 'b', nama: 'B', kode: 'B', fotoUrl: null, hargaEfektif: 3000 };

describe('withQty', () => {
  it('ongkir produk ikut dihitung sekali per produk, sama dengan server', () => {
    const next = withQty(cart, { ...productB, ongkir: 5000 }, 3);
    expect(next.items[1].ongkir).toBe(5000);
    expect(next).toMatchObject({
      totalBarang: 11000,
      totalOngkir: 5000,
      totalBelanja: 16000,
      sisaSaldo: -6000,
    });
    expect(withQty(next, { id: 'b' }, 1).totalOngkir).toBe(5000);
  });

  it('menambah item baru dengan addSeq berikutnya dan menghitung ulang total', () => {
    const next = withQty(cart, productB, 2);
    expect(next.items[1]).toMatchObject({ productId: 'b', qty: 2, subtotal: 6000, addSeq: 2 });
    expect(next).toMatchObject({ totalBelanja: 8000, sisaSaldo: 2000, jumlahItem: 4 });
    expect(cart.items).toHaveLength(1);
  });

  it('mengubah qty dan menghapus item (qty 0)', () => {
    expect(withQty(cart, { id: 'a' }, 3).items[0]).toMatchObject({ qty: 3, subtotal: 3000 });
    expect(withQty(cart, { id: 'a' }, 0)).toMatchObject({
      items: [],
      totalBelanja: 0,
      sisaSaldo: 10000,
      jumlahItem: 0,
    });
  });
});

describe('helper katalog', () => {
  it('qtyOf, categoriesOf, starText', () => {
    expect(qtyOf(cart, 'a')).toBe(2);
    expect(qtyOf(cart, 'x')).toBe(0);
    expect(qtyOf(null, 'a')).toBe(0);
    expect(categoriesOf([{ kategori: 'B' }, { kategori: 'A' }, { kategori: 'B' }])).toEqual([
      'Semua',
      'B',
      'A',
    ]);
    expect(starText(4.5)).toBe('★★★★½');
    expect(starText(4.2)).toBe('★★★★☆');
    expect(starText(0)).toBe('☆☆☆☆☆');
  });
});
