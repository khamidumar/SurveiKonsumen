import { describe, expect, it } from 'vitest';

import {
  emptyProductForm,
  formFromProduct,
  productPayload,
  productQuery,
  emptyProductFilters,
} from './product-form.js';

describe('product-form', () => {
  it('payload buat: kode ikut, string kosong jadi null, angka dikonversi', () => {
    const form = { ...emptyProductForm(), kode: ' PRD-1 ', grup: 'G', nama: 'N', kategori: 'K' };
    form.hargaNormal = '15000';
    expect(productPayload(form, { editing: false })).toEqual({
      kode: 'PRD-1',
      grup: 'G',
      nama: 'N',
      kategori: 'K',
      genderTag: 'UNISEX',
      hargaNormal: 15000,
      hargaDiskon: null,
      rating: 4.5,
      jumlahTerjual: 0,
      kriteria: 'HARGA_NORMAL',
      fotoUrl: null,
      deskripsi: null,
      isActive: true,
    });
  });

  it('payload ubah tanpa kode; bolak-balik dari produk', () => {
    const product = {
      kode: 'A',
      grup: 'G',
      nama: 'N',
      kategori: 'K',
      genderTag: 'PRIA',
      hargaNormal: 20000,
      hargaDiskon: 15000,
      rating: 4.8,
      jumlahTerjual: 7,
      kriteria: 'TERLARIS',
      fotoUrl: '/uploads/abc12345.png',
      deskripsi: null,
      isActive: false,
    };
    const payload = productPayload(formFromProduct(product), { editing: true });
    expect(payload.kode).toBeUndefined();
    expect(payload).toMatchObject({
      hargaDiskon: 15000,
      rating: 4.8,
      fotoUrl: '/uploads/abc12345.png',
    });
  });

  it('query filter', () => {
    expect(productQuery({ ...emptyProductFilters(), q: '  kaos ' }, 2)).toMatchObject({
      q: 'kaos',
      page: 2,
      pageSize: 20,
    });
  });
});
