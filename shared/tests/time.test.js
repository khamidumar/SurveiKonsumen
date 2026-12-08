import { describe, expect, it } from 'vitest';

import {
  endOfWibDay,
  formatWibDateTime,
  formatWibFileStamp,
  minutesBetween,
  startOfWibDay,
} from '../src/time.js';

describe('waktu WIB', () => {
  it('format tanggal-waktu dan cap berkas melewati batas hari UTC', () => {
    const utc = new Date('2026-12-07T18:30:05.000Z'); // 01:30:05 WIB tanggal 8
    expect(formatWibDateTime(utc)).toBe('2026-12-08 01:30:05');
    expect(formatWibDateTime('2026-12-07T18:30:05.000Z')).toBe('2026-12-08 01:30:05');
    expect(formatWibFileStamp(utc)).toBe('20261208-0130');
    expect(formatWibDateTime(null)).toBe('');
    expect(formatWibDateTime('bukan tanggal')).toBe('');
  });

  it('minutesBetween: 2 desimal; null bila belum selesai atau terbalik', () => {
    const a = new Date('2026-01-01T00:00:00Z');
    expect(minutesBetween(a, new Date('2026-01-01T00:12:20Z'))).toBe(12.33);
    expect(minutesBetween(a, null)).toBeNull();
    expect(minutesBetween(new Date('2026-01-02T00:00:00Z'), a)).toBeNull();
  });

  it('awal/akhir hari WIB', () => {
    expect(startOfWibDay('2026-12-07').toISOString()).toBe('2026-12-06T17:00:00.000Z');
    expect(endOfWibDay('2026-12-07').toISOString()).toBe('2026-12-07T16:59:59.999Z');
  });
});
