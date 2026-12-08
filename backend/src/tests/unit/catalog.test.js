import { describe, expect, it } from 'vitest';

import { buildCatalog } from '../../lib/catalog/index.js';

function p(id, grup, extra = {}) {
  return {
    id,
    kode: id.toUpperCase(),
    grup,
    nama: `Produk ${id}`,
    kategori: 'Pengereman',
    hargaNormal: 100000,
    hargaDiskon: null,
    rating: 4.5,
    jumlahTerjual: 10,
    kriteria: 'HARGA_NORMAL',
    fotoUrl: null,
    deskripsi: null,
    ...extra,
  };
}

/** 10 grup × 2 varian. */
function makeProducts() {
  const out = [];
  for (let g = 1; g <= 10; g += 1) out.push(p(`p${g}a`, `G${g}`), p(`p${g}b`, `G${g}`));
  return out;
}

const build = (overrides = {}) =>
  buildCatalog({
    seed: 12345,
    randomizeCatalogOrder: true,
    products: makeProducts(),
    ...overrides,
  });

const ids = (r) => r.items.map((i) => i.productId);

describe('buildCatalog (PRD §10 v1.7: katalog seragam)', () => {
  it('semua produk aktif tampil tepat sekali; posisi 1..n', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const r = build({ seed });
      expect([...ids(r)].sort()).toEqual(
        makeProducts()
          .map((x) => x.id)
          .sort(),
      );
      expect(r.items.map((i) => i.position)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    }
  });

  it('seed sama + data sama ⇒ urutan identik, tidak bergantung urutan input', () => {
    expect(build()).toEqual(build());
    expect(ids(build({ products: makeProducts().reverse() }))).toEqual(ids(build()));
  });

  it('seed berbeda ⇒ urutan berbeda (isi tetap sama)', () => {
    const orders = new Set();
    for (let seed = 1; seed <= 20; seed += 1) orders.add(ids(build({ seed })).join(','));
    expect(orders.size).toBeGreaterThan(10);
  });

  it('varian satu grup tidak bersebelahan bila acak & ada lebih dari satu grup', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const grups = build({ seed }).items.map((i) => i.snapshot.grup);
      for (let i = 1; i < grups.length; i += 1) expect(grups[i]).not.toBe(grups[i - 1]);
    }
  });

  it('randomizeCatalogOrder=false ⇒ urut kode, sama untuk semua seed', () => {
    const a = build({ randomizeCatalogOrder: false, seed: 1 });
    const b = build({ randomizeCatalogOrder: false, seed: 999 });
    const kodes = a.items.map((i) => i.snapshot.kode);
    expect(kodes).toEqual([...kodes].sort());
    expect(ids(a)).toEqual(ids(b));
  });

  it('produk ganda pada input hanya tampil sekali; tanpa produk ⇒ katalog kosong', () => {
    const one = p('x1', 'G');
    expect(build({ products: [one, { ...one }] }).items).toHaveLength(1);
    expect(build({ products: [] }).items).toEqual([]);
  });

  it('snapshot membekukan field produk (tanpa atribut gender)', () => {
    const r = build({ products: [p('x1', 'G', { hargaDiskon: 80000, deskripsi: 'D' })] });
    expect(r.items[0]).toEqual({
      productId: 'x1',
      position: 1,
      snapshot: {
        kode: 'X1',
        grup: 'G',
        nama: 'Produk x1',
        kategori: 'Pengereman',
        hargaNormal: 100000,
        hargaDiskon: 80000,
        rating: 4.5,
        jumlahTerjual: 10,
        kriteria: 'HARGA_NORMAL',
        fotoUrl: null,
        deskripsi: 'D',
      },
    });
  });

  it('seed bukan integer ditolak', () => {
    expect(() => build({ seed: 1.5 })).toThrow(RangeError);
  });
});
