import { describe, expect, it } from 'vitest';

import { filteredFilename } from '../../lib/export-filename.js';
import { describeDataFilters } from '../../lib/export-filter-text.js';

// 14.30 WIB, 14 Desember 2026.
const NOW = new Date('2026-12-14T07:30:00.000Z');
const STAMP = '(14-12-2026 14.30)';
const name = (filters) => filteredFilename('Data Survei Lengkap', filters, 'xlsx', NOW);

describe('nama file mengikuti filter', () => {
  it('tanpa filter: Semua Responden', () => {
    expect(name({ excludeFlagged: false })).toBe(
      `Data Survei Lengkap - Semua Responden ${STAMP}.xlsx`,
    );
  });

  it('beberapa filter ditulis dengan urutan tetap', () => {
    expect(name({ usia: '20_24', gender: 'PEREMPUAN', status: 'COMPLETED' })).toBe(
      `Data Survei Lengkap - Selesai, Perempuan, Usia 20-24 ${STAMP}.xlsx`,
    );
  });

  it('lebih dari tiga filter diringkas', () => {
    expect(
      name({
        status: 'COMPLETED',
        gender: 'PEREMPUAN',
        usia: '20_24',
        pendapatan: '1_3JT',
        kecenderungan: 'H',
      }),
    ).toBe(`Data Survei Lengkap - Selesai, Perempuan, Usia 20-24, +2 filter ${STAMP}.xlsx`);
  });

  it('label pendek aman untuk nama file', () => {
    for (const [filters, label] of [
      [{ pendapatan: 'LT_1JT' }, 'Pendapatan di bawah 1 jt'],
      [{ pendapatan: 'GTE_10JT' }, 'Pendapatan 10 jt ke atas'],
      [{ usia: 'LT_20' }, 'Usia di bawah 20'],
      [{ usia: 'GTE_40' }, 'Usia 40 ke atas'],
      [{ paylater: 'AKTIF_SERING' }, 'PayLater aktif'],
      [{ kecenderungan: 'H' }, 'Pemburu harga'],
      [{ excludeFlagged: true }, 'Tanpa data bermasalah'],
    ]) {
      expect(name(filters)).toBe(`Data Survei Lengkap - ${label} ${STAMP}.xlsx`);
    }
  });

  it('rentang tanggal pendaftaran', () => {
    const range = { dateFrom: '2026-12-01', dateTo: '2026-12-14' };
    expect(name(range)).toContain('- Daftar 01-12 sd 14-12 (');
    expect(name({ dateFrom: '2026-12-01' })).toContain('- Daftar sejak 01-12 (');
    expect(name({ dateTo: '2026-12-14' })).toContain('- Daftar sd 14-12 (');
  });

  it('CSV memakai nama sheet', () => {
    expect(filteredFilename('Data_Responden', { gender: 'LAKI_LAKI' }, 'csv', NOW)).toBe(
      `Data_Responden - Laki-laki ${STAMP}.csv`,
    );
  });
});

describe('describeDataFilters (rincian lengkap di dalam rangkuman)', () => {
  it('tanpa filter', () => {
    expect(describeDataFilters({})).toBe('Semua responden');
  });

  it('semua filter ditulis lengkap', () => {
    expect(
      describeDataFilters({
        status: 'COMPLETED',
        dateFrom: '2026-12-01',
        dateTo: '2026-12-14',
        gender: 'PEREMPUAN',
        usia: '20_24',
        pendapatan: '1_3JT',
        paylater: 'SESEKALI',
        kecenderungan: 'H',
        excludeFlagged: true,
      }),
    ).toBe(
      'Status: Selesai; Tanggal daftar: 01-12-2026 sampai 14-12-2026; Jenis kelamin: Perempuan; ' +
        'Usia: 20-24; Pendapatan: Rp1 juta - Rp2,9 juta; ' +
        'PayLater: Ya, tetapi hanya sesekali menggunakannya.; ' +
        'Kecenderungan tertinggi: Pemburu harga; Data bermasalah dibuang',
    );
  });
});
