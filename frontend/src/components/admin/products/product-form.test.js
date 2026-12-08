import { describe, expect, it } from 'vitest';

import {
  emptyProductForm,
  formFromProduct,
  productPayload,
  productQuery,
  emptyProductFilters,
  productFormError,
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
      hargaNormal: 15000,
      hargaDiskon: null,
      rating: 4.5,
      jumlahTerjual: 0,
      ongkir: 0,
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

  it('ongkir: sakelar Gratis ongkir = 0, dimatikan = nominal yang diisi', () => {
    const form = emptyProductForm();
    expect(form.gratisOngkir).toBe(true);
    expect(productPayload({ ...form, ongkir: '9000' }, { editing: true }).ongkir).toBe(0);
    const paid = { ...form, gratisOngkir: false, ongkir: '15000' };
    expect(productPayload(paid, { editing: true }).ongkir).toBe(15000);
    expect(productFormError(paid)).toBeNull();

    const back = formFromProduct({ ...emptyProductForm(), ongkir: 12000, hargaNormal: 1 });
    expect(back).toMatchObject({ gratisOngkir: false, ongkir: '12000' });
    expect(formFromProduct({ ...emptyProductForm(), ongkir: 0, hargaNormal: 1 }).gratisOngkir).toBe(
      true,
    );
  });

  it('ongkir berbayar wajib bilangan bulat > 0', () => {
    for (const ongkir of ['', '0', '-5', '1500.5']) {
      expect(productFormError({ ...emptyProductForm(), gratisOngkir: false, ongkir })).toMatch(
        /Gratis ongkir/,
      );
    }
    expect(productFormError(emptyProductForm())).toBeNull();
  });

  it('query filter', () => {
    expect(productQuery({ ...emptyProductFilters(), q: '  kaos ' }, 2)).toMatchObject({
      q: 'kaos',
      page: 2,
      pageSize: 20,
    });
  });
});
