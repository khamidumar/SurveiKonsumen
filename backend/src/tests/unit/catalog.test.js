import { describe, expect, it } from 'vitest';

import { buildCatalog, computeQuotas } from '../../lib/catalog/index.js';

function p(id, grup, genderTag, extra = {}) {
  return {
    id,
    kode: id.toUpperCase(),
    grup,
    nama: `Produk ${id}`,
    kategori: 'Fashion',
    genderTag,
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

/** 6 grup PRIA, 2 grup WANITA, 2 grup UNISEX; tiap grup 2 varian. */
function makeProducts() {
  const out = [];
  const tagFor = (g) => {
    if (g <= 6) return 'PRIA';
    return g <= 8 ? 'WANITA' : 'UNISEX';
  };
  for (let g = 1; g <= 10; g += 1) {
    out.push(p(`p${g}a`, `G${g}`, tagFor(g)), p(`p${g}b`, `G${g}`, tagFor(g)));
  }
  return out;
}

const build = (overrides = {}) =>
  buildCatalog({
    gender: 'LAKI_LAKI',
    seed: 12345,
    catalogSize: 10,
    dominantRatio: 70,
    randomizeCatalogOrder: true,
    products: makeProducts(),
    ...overrides,
  });

const ids = (r) => r.items.map((i) => i.productId);

describe('buildCatalog (PRD §10)', () => {
  it('seed sama + data sama ⇒ katalog & urutan identik', () => {
    expect(build()).toEqual(build());
    // Urutan input produk tidak memengaruhi hasil.
    expect(ids(build({ products: makeProducts().reverse() }))).toEqual(ids(build()));
  });

  it('seed berbeda ⇒ katalog berbeda (untuk banyak seed)', () => {
    const results = new Set();
    for (let seed = 1; seed <= 20; seed += 1) results.add(ids(build({ seed })).join(','));
    expect(results.size).toBeGreaterThan(10);
  });

  it('jumlah produk = min(N, total produk aktif)', () => {
    expect(build().items).toHaveLength(10);
    expect(build({ catalogSize: 999 }).items).toHaveLength(20);
    expect(build({ catalogSize: 0 }).items).toHaveLength(0);
    expect(build({ products: [] }).items).toHaveLength(0);
  });

  it('proporsi dominan : lawan sesuai kuota untuk laki-laki dan perempuan', () => {
    for (const [gender, dominantTags, opposite] of [
      ['LAKI_LAKI', ['PRIA', 'UNISEX'], 'WANITA'],
      ['PEREMPUAN', ['WANITA', 'UNISEX'], 'PRIA'],
    ]) {
      for (let seed = 1; seed <= 30; seed += 1) {
        const r = build({ gender, seed });
        expect(r.dominantCount).toBe(7);
        expect(r.oppositeCount).toBe(3);
        for (const item of r.items) {
          if (item.isDominant) expect(dominantTags).toContain(item.snapshot.genderTag);
          else expect(item.snapshot.genderTag).toBe(opposite);
        }
      }
    }
  });

  it('tidak ada produk duplikat; posisi 1..n', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const r = build({ seed, catalogSize: 15 });
      expect(new Set(ids(r)).size).toBe(15);
      expect(r.items.map((i) => i.position)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    }
  });

  it('grup terpilih memuat ≥ 2 varian bila memungkinkan', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const r = build({ seed });
      const counts = new Map();
      for (const it of r.items)
        counts.set(it.snapshot.grup, (counts.get(it.snapshot.grup) ?? 0) + 1);
      const singletons = [...counts.values()].filter((c) => c === 1).length;
      // Kuota ganjil per pool (7 & 3) dengan grup berisi 2 → paling banyak 1 grup tunggal per pool.
      expect(singletons).toBeLessThanOrEqual(2);
    }
  });

  it('varian satu grup tidak bersebelahan bila acak & ada lebih dari satu grup', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const grups = build({ seed }).items.map((i) => i.snapshot.grup);
      for (let i = 1; i < grups.length; i += 1) expect(grups[i]).not.toBe(grups[i - 1]);
    }
  });

  it('rasio 0 ⇒ semua lawan; rasio 100 ⇒ semua dominan', () => {
    const zero = build({ catalogSize: 4, dominantRatio: 0 });
    expect(zero).toMatchObject({ dominantCount: 0, oppositeCount: 4 });
    const all = build({ dominantRatio: 100 });
    expect(all).toMatchObject({ dominantCount: 10, oppositeCount: 0 });
  });

  it('pool lawan kurang ⇒ sisa diambil dari dominan + peringatan', () => {
    const products = [
      p('w1', 'GW', 'WANITA'),
      ...Array.from({ length: 10 }, (_, i) => p(`m${i}`, `GM${Math.floor(i / 2)}`, 'PRIA')),
    ];
    const r = build({ seed: 5, products });
    expect(r.items).toHaveLength(10);
    expect(r).toMatchObject({ oppositeCount: 1, dominantCount: 9 });
    expect(r.warnings.join(' ')).toMatch(/opposite pool kurang/);
  });

  it('randomizeCatalogOrder=false ⇒ urut berdasarkan id', () => {
    const r = build({ randomizeCatalogOrder: false });
    expect(ids(r)).toEqual([...ids(r)].sort());
  });

  it('snapshot membekukan field produk', () => {
    const r = build({ products: [p('x1', 'G', 'PRIA', { hargaDiskon: 80000, deskripsi: 'D' })] });
    expect(r.items[0].snapshot).toEqual({
      kode: 'X1',
      grup: 'G',
      nama: 'Produk x1',
      kategori: 'Fashion',
      genderTag: 'PRIA',
      hargaNormal: 100000,
      hargaDiskon: 80000,
      rating: 4.5,
      jumlahTerjual: 10,
      kriteria: 'HARGA_NORMAL',
      fotoUrl: null,
      deskripsi: 'D',
    });
  });

  it('input tidak valid ditolak', () => {
    expect(() => build({ catalogSize: -1 })).toThrow(RangeError);
    expect(() => build({ dominantRatio: 101 })).toThrow(RangeError);
  });
});

describe('computeQuotas', () => {
  it('Qd = round(N×R/100), Qo = N − Qd', () => {
    expect(computeQuotas(10, 70, 50, 50)).toMatchObject({ qd: 7, qo: 3 });
    expect(computeQuotas(15, 70, 50, 50)).toMatchObject({ qd: 11, qo: 4 });
  });

  it('pool dominan kurang ⇒ sisa dari lawan', () => {
    const r = computeQuotas(10, 70, 4, 50);
    expect(r).toMatchObject({ qd: 4, qo: 6 });
    expect(r.warnings).toHaveLength(1);
  });
});
