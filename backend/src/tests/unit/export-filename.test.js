import { describe, expect, it } from 'vitest';

import {
  dashboardFilename,
  dataCsvFilename,
  dataWorkbookFilename,
  respondentFilename,
} from '../../lib/export-filename.js';

// 09.07 WIB, 14 Desember 2026.
const NOW = new Date('2026-12-14T02:07:30.000Z');
const named = (nama) => respondentFilename({ idResponden: 'R-00042', nama }, NOW);

describe('nama file ekspor', () => {
  it('per responden: ID, nama, dan tanggal', () => {
    expect(named('Budi Santoso')).toBe('Rangkuman R-00042 - Budi Santoso (14-12-2026).xlsx');
  });

  it('dashboard, semua data, dan CSV memakai tanggal serta jam WIB', () => {
    expect(dashboardFilename(NOW)).toBe('Rangkuman Dashboard (14-12-2026 09.07).xlsx');
    expect(dataWorkbookFilename(NOW)).toBe('Data Survei Lengkap (14-12-2026 09.07).xlsx');
    expect(dataCsvFilename('Data_Responden', NOW)).toBe(
      'Data Survei - Data_Responden (14-12-2026 09.07).csv',
    );
  });

  it('tanggal mengikuti WIB, bukan UTC', () => {
    expect(dashboardFilename(new Date('2026-12-31T17:30:00.000Z'))).toBe(
      'Rangkuman Dashboard (01-01-2027 00.30).xlsx',
    );
  });

  it('karakter yang dilarang di nama file dibuang dan spasi dirapatkan', () => {
    expect(named('  Ani \\ /:*?"<>|  Wati\r\n\t ')).toBe(
      'Rangkuman R-00042 - Ani Wati (14-12-2026).xlsx',
    );
  });

  it('huruf beraksen dipertahankan', () => {
    expect(named('Renée Ñandu')).toBe('Rangkuman R-00042 - Renée Ñandu (14-12-2026).xlsx');
  });

  it('nama sangat panjang dipotong 60 karakter tanpa sisa titik atau spasi', () => {
    expect(named(`${'a'.repeat(58)}. ${'b'.repeat(20)}`)).toBe(
      `Rangkuman R-00042 - ${'a'.repeat(58)} (14-12-2026).xlsx`,
    );
  });

  it('nama kosong setelah dibersihkan dihilangkan', () => {
    for (const nama of ['', ' ?? ', null]) {
      expect(named(nama)).toBe('Rangkuman R-00042 (14-12-2026).xlsx');
    }
  });
});
