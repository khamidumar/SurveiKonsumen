import { describe, expect, it } from 'vitest';

import {
  discountPercent,
  formatOngkir,
  formatRespondentId,
  formatResumeCode,
  formatTerjual,
  isValidResumeCode,
} from '../src/format.js';

describe('formatTerjual', () => {
  it('angka di bawah seribu tampil apa adanya', () => {
    expect(formatTerjual(850)).toBe('850 terjual');
  });
  it('ribuan diringkas dengan koma desimal', () => {
    expect(formatTerjual(1200)).toBe('1,2rb+ terjual');
    expect(formatTerjual(15000)).toBe('15rb+ terjual');
  });
});

describe('discountPercent', () => {
  it('membulatkan persen diskon', () => {
    expect(discountPercent(199000, 99500)).toBe(50);
    expect(discountPercent(350000, 210000)).toBe(40);
  });
  it('null bila tanpa diskon atau diskon tidak valid', () => {
    expect(discountPercent(100000, null)).toBeNull();
    expect(discountPercent(100000, 100000)).toBeNull();
  });
});

describe('format ID & kode lanjut', () => {
  it('ID responden dipad 5 digit', () => {
    expect(formatRespondentId(42)).toBe('R-00042');
  });
  it('kode lanjut ditampilkan dengan tanda hubung', () => {
    expect(formatResumeCode('abcd2345')).toBe('ABCD-2345');
    expect(isValidResumeCode('ABCD-2345')).toBe(true);
    expect(isValidResumeCode('ABCD-0O1I')).toBe(false);
  });
});

describe('formatOngkir', () => {
  it('0 = gratis ongkir, lainnya nominal Rupiah', () => {
    expect(formatOngkir(0)).toBe('Gratis ongkir');
    expect(formatOngkir(12000)).toBe('Ongkir Rp 12.000');
  });
});
