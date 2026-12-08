import { describe, expect, it } from 'vitest';

import { cartView, ongkirFromSnapshot, toClientProduct } from '../../lib/cart.js';
import { toSnapshot } from '../../lib/catalog/index.js';

const snap = (over = {}) => ({
  kode: 'P1',
  nama: 'Produk',
  hargaNormal: 100000,
  hargaDiskon: null,
  ...over,
});

describe('ongkirFromSnapshot', () => {
  it('snapshot lama tanpa ongkir dibaca 0 (gratis ongkir)', () => {
    expect(ongkirFromSnapshot(snap())).toBe(0);
  });

  it('ongkir integer >= 0 dipakai apa adanya', () => {
    expect(ongkirFromSnapshot(snap({ ongkir: 15000 }))).toBe(15000);
  });

  it('ongkir rusak tidak pernah dianggap 0', () => {
    expect(() => ongkirFromSnapshot(snap({ ongkir: -1 }))).toThrow();
    expect(() => ongkirFromSnapshot(snap({ ongkir: 1.5 }))).toThrow();
    expect(() => ongkirFromSnapshot(snap({ ongkir: '1000' }))).toThrow();
  });
});

describe('cartView dengan ongkir', () => {
  it('ongkir sekali per produk; total bayar = barang + ongkir', () => {
    const rows = [
      { productId: 'a', qty: 2, addSeq: 1, snapshot: snap({ ongkir: 10000 }) },
      { productId: 'b', qty: 1, addSeq: 2, snapshot: snap({ kode: 'P2', hargaDiskon: 50000 }) },
    ];
    const view = cartView(rows, 500000, 5);
    expect(view.items.map((i) => i.ongkir)).toEqual([10000, 0]);
    expect(view.totalBarang).toBe(250000);
    expect(view.totalOngkir).toBe(10000);
    expect(view.totalBelanja).toBe(260000);
    expect(view.sisaSaldo).toBe(240000);
  });
});

describe('snapshot katalog', () => {
  it('toSnapshot membekukan ongkir dan toClientProduct meneruskannya', () => {
    const s = toSnapshot({ ...snap(), ongkir: 12000, rating: 4.5, jumlahTerjual: 3 });
    expect(s.ongkir).toBe(12000);
    expect(toClientProduct('id-1', 1, s).ongkir).toBe(12000);
    expect(toClientProduct('id-1', 1, snap()).ongkir).toBe(0);
  });
});
