import { describe, expect, it } from 'vitest';

import {
  isDangerousText,
  jsonCell,
  numberCell,
  sanitizeText,
  textCell,
} from '../../lib/excel/sanitize.js';

describe('Excel formula injection sanitizer', () => {
  it('mendeteksi sel berawalan karakter berbahaya', () => {
    expect(isDangerousText('=SUM(1,1)')).toBe(true);
    expect(isDangerousText('+A1')).toBe(true);
    expect(isDangerousText('-1+1')).toBe(true);
    expect(isDangerousText('@SUM')).toBe(true);
    expect(isDangerousText('\tHati-hati')).toBe(true);
    expect(isDangerousText('\rHalo')).toBe(true);
    expect(isDangerousText('Nama Biasa')).toBe(false);
  });

  it('menambahkan awalan petik tunggal pada teks berbahaya', () => {
    expect(sanitizeText('=HYPERLINK("http://")')).toBe('\'=HYPERLINK("http://")');
    expect(sanitizeText('Aman')).toBe('Aman');
  });

  it('menangani textCell, numberCell, dan jsonCell', () => {
    expect(textCell('=DANGER')).toBe("'=DANGER");
    expect(textCell(null)).toBeNull();
    expect(numberCell(15000)).toBe(15000);
    expect(numberCell(-500)).toBe(-500);
    expect(numberCell(Number.NaN)).toBeNull();
    expect(numberCell(null)).toBeNull();
    expect(jsonCell({ a: '=foo' })).toBe('{"a":"=foo"}');
  });
});
