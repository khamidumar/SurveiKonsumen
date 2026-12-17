import { describe, expect, it } from 'vitest';

import { validateProductImportRow } from '../src/validators/product-import.js';

const row = {
  kode_produk: 'P-01',
  grup: 'G-KAOS',
  nama: 'Kaos Polos',
  kategori: 'Fashion',
  harga_normal: '100000',
  harga_diskon: '',
  rating: '4.5',
  jumlah_terjual: '10',
  tipe_kriteria: 'HARGA_NORMAL',
};

describe('validateProductImportRow: ongkir', () => {
  it('kolom ongkir kosong atau tidak ada = 0 (gratis ongkir)', () => {
    expect(validateProductImportRow(row).data.ongkir).toBe(0);
    expect(validateProductImportRow({ ...row, ongkir: '  ' }).data.ongkir).toBe(0);
  });

  it('ongkir bilangan bulat dibaca apa adanya', () => {
    expect(validateProductImportRow({ ...row, ongkir: '12000' }).data.ongkir).toBe(12000);
  });

  it('ongkir negatif, desimal, atau teks ditolak dengan pesan', () => {
    for (const ongkir of ['-1', '1500.5', 'gratis']) {
      const r = validateProductImportRow({ ...row, ongkir });
      expect(r.ok).toBe(false);
      expect(r.messages.join(' ')).toMatch(/ongkir/);
    }
  });
});

describe('validateProductImportRow: batas kolom INTEGER', () => {
  it.each(['harga_normal', 'harga_diskon', 'jumlah_terjual'])(
    '%s di atas 2147483647 ditolak',
    (key) => {
      const r = validateProductImportRow({
        ...row,
        harga_normal: '4000000000',
        [key]: '3000000000',
      });
      expect(r.ok).toBe(false);
      expect(r.messages.join(' ')).toContain(`${key} maksimal`);
    },
  );
});
