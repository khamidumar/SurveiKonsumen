import { describe, expect, it } from 'vitest';

import { productCreateSchema } from '../src/validators/product.js';

const base = {
  kode: 'P-01',
  grup: 'Kaos',
  nama: 'Kaos Polos',
  kategori: 'Fashion',
  genderTag: 'UNISEX',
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
