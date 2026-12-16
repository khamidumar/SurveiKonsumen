import { describe, expect, it } from 'vitest';

import { productCreateSchema } from '../src/validators/product.js';

const base = {
  kode: 'P-01',
  grup: 'Kaos',
  nama: 'Kaos Polos',
  kategori: 'Fashion',
  hargaNormal: 100000,
  hargaDiskon: 80000,
  rating: 4.5,
  jumlahTerjual: 10,
  kriteria: 'DISKON_BESAR',
};

const fotoError = (fotoUrl) => {
  const r = productCreateSchema.safeParse({ ...base, fotoUrl });
  return r.success ? null : r.error.issues.find((i) => i.path[0] === 'fotoUrl')?.message;
};

describe('productCreateSchema', () => {
  it('fotoUrl: https, foto upload lokal, atau placeholder seed', () => {
    expect(fotoError('https://cdn.example/a.jpg')).toBeNull();
    expect(fotoError('/uploads/0123456789abcdef0123456789abcdef.webp')).toBeNull();
    expect(fotoError('/placeholder-product.svg')).toBeNull();
    expect(fotoError(null)).toBeNull();
  });

  it('fotoUrl lain ditolak dengan pesan lama', () => {
    expect(fotoError('http://cdn.example/a.jpg')).toBe('URL foto harus https.');
    expect(fotoError('bukan url')).toBe('URL foto tidak valid.');
    expect(fotoError('/uploads/../.env')).toBe('URL foto tidak valid.');
    expect(fotoError('javascript:alert(1)')).toBe('URL foto harus https.');
  });

  it('harga diskon harus < harga normal; rating maksimal 1 desimal', () => {
    const diskon = productCreateSchema.safeParse({ ...base, hargaDiskon: 100000 });
    expect(diskon.error.issues[0]).toMatchObject({
      path: ['hargaDiskon'],
      message: 'Harga diskon harus lebih kecil dari harga normal.',
    });
    const rating = productCreateSchema.safeParse({ ...base, rating: 4.55 });
    expect(rating.error.issues[0].path).toEqual(['rating']);
  });
});

describe('productCreateSchema: ongkir', () => {
  const parse = (ongkir) => productCreateSchema.safeParse({ ...base, ongkir });

  it('tanpa ongkir = 0 (gratis ongkir)', () => {
    expect(productCreateSchema.parse(base).ongkir).toBe(0);
  });

  it('ongkir bilangan bulat >= 0 diterima', () => {
    expect(parse(0).success).toBe(true);
    expect(parse(15000).data.ongkir).toBe(15000);
  });

  it('ongkir negatif, desimal, atau terlalu besar ditolak', () => {
    expect(parse(-1).success).toBe(false);
    expect(parse(1500.5).success).toBe(false);
    expect(parse(1_000_001).success).toBe(false);
  });
});

describe('productCreateSchema: batas kolom INTEGER', () => {
  it.each(['hargaNormal', 'hargaDiskon', 'jumlahTerjual'])(
    '%s di atas 2147483647 ditolak',
    (key) => {
      const input = {
        ...base,
        hargaNormal: 4_000_000_000,
        hargaDiskon: null,
        [key]: 3_000_000_000,
      };
      const r = productCreateSchema.safeParse(input);
      expect(r.success).toBe(false);
      expect(r.error.issues.some((i) => i.path[0] === key)).toBe(true);
    },
  );
});
