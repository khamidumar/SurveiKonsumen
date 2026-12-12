import { describe, expect, it } from 'vitest';

import { buildDashboardSummary, buildRespondentSummary } from '../../lib/excel/summary-workbook.js';

const NOW = new Date('2026-12-12T03:00:00Z');
const rows = (wb, name) => {
  const out = [];
  wb.getWorksheet(name).eachRow({ includeEmpty: false }, (r) => out.push(r.values.slice(1)));
  return out;
};
const value = (list, label) => list.find((r) => r[0] === label)?.[1];

const tendencies = Object.fromEntries(
  ['H', 'K', 'S', 'I', 'W', 'P'].map((c, i) => [c, { score: 50 + i, level: 'MID', covered: 2 }]),
);
const detail = (order) => ({
  respondent: {
    id: 'uuid-1',
    idResponden: 'R-00007',
    status: 'COMPLETED',
    usia: 31,
    gender: 'PEREMPUAN',
    pendapatan: '3_5JT',
    paylater: 'SESEKALI',
    dupFlag: false,
    attentionPassed: true,
    nama: 'Nama Rahasia',
    tanggalLahir: '1995-05-05',
  },
  profile: {
    type: { kind: 'SINGLE', label: 'Pemburu harga' },
    tendencies,
    kriteriaDominan: 'HARGA_MURAH',
  },
  order,
});

describe('buildRespondentSummary', () => {
  it('uang integer, teks berbahaya diberi awalan kutip, ada nama tetapi tanpa tanggal lahir', () => {
    const wb = buildRespondentSummary({
      exportedAt: NOW,
      detail: detail({
        saldoAwal: '500000',
        totalBelanja: '45000',
        totalOngkir: '5000',
        sisaSaldo: '455000',
        jumlahItem: 2,
        kategoriDominan: '=Kategori',
        items: [
          {
            kode: 'P1',
            nama: '=HYPERLINK("x")',
            kategori: '+Aksesori',
            kriteria: 'HARGA_MURAH',
            qty: 2,
            hargaFinal: 20000,
            subtotal: 40000,
            ongkir: 5000,
          },
        ],
      }),
    });
    const overview = rows(wb, 'Ringkasan');
    expect(value(overview, 'ID responden')).toBe('R-00007');
    expect(value(overview, 'Nama')).toBe('Nama Rahasia');
    expect(value(overview, 'Tipe pembeli')).toBe('Pemburu harga');
    expect(value(overview, 'Skor Pemburu harga (0-100)')).toBe(50);
    const shop = rows(wb, 'Belanja');
    expect(value(shop, 'Total bayar')).toBe(45000);
    expect(value(shop, 'Total barang')).toBe(40000);
    expect(value(shop, 'Kategori dominan')).toBe("'=Kategori");
    const item = shop.find((r) => r[0] === 'P1');
    expect(item.slice(1, 4)).toEqual(['\'=HYPERLINK("x")', "'+Aksesori", 'Harga murah']);
    expect(item.slice(4)).toEqual([2, 20000, 40000, 5000]);
    const everything = JSON.stringify(wb.worksheets.map((w) => rows(wb, w.name)));
    expect(everything).not.toContain('1995-05-05');
  });

  it('belum checkout: sheet Belanja hanya berisi keterangan', () => {
    const wb = buildRespondentSummary({ exportedAt: NOW, detail: detail(null) });
    expect(rows(wb, 'Belanja').flat()).toContain('Responden ini belum checkout.');
  });
});

describe('buildDashboardSummary', () => {
  const group = (key, label, n, small) => ({
    key,
    label,
    n,
    small,
    distribution: [
      { key: 'H', count: n, percent: 100 },
      { key: 'MIX', count: 0, percent: 0 },
    ],
    means: { H: 70, K: null, S: 40, I: 30, W: 20, P: 10 },
  });
  const input = (groups) => ({
    exportedAt: NOW,
    filters: { gender: 'PEREMPUAN' },
    stats: {
      respondents: { total: 10, completed: 4, dupFlag: 1, attentionCheckFailed: 2 },
      averageDurationSeconds: 1500,
      funnel: { registered: 10, surveyDone: 6, cartFilled: 5, completed: 4 },
      quality: { total: 3 },
    },
    profile: {
      groupBy: groups.length ? 'gender' : 'none',
      includeFlagged: false,
      total: 4,
      excludedFlagged: 2,
      overall: group('all', 'Semua responden', 4, true),
      groups,
    },
  });

  it('ringkasan progres: persen dan durasi dihitung, angka integer', () => {
    const wb = buildDashboardSummary(input([]));
    const overview = rows(wb, 'Ringkasan');
    expect(value(overview, 'Persen selesai (%)')).toBe(40);
    expect(value(overview, 'Belum selesai')).toBe(6);
    expect(value(overview, 'Rata-rata durasi sampai selesai (menit)')).toBe(25);
    expect(value(overview, 'Checkout')).toBe(4);
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Ringkasan', 'Tipe_Pembeli', 'Catatan']);
  });

  it('tipe pembeli: kelompok kecil ditandai, skor kosong tetap kosong, filter ditulis', () => {
    const wb = buildDashboardSummary(input([group('P', 'Perempuan', 3, true)]));
    const flat = rows(wb, 'Tipe_Pembeli').flat().map(String);
    expect(flat.some((c) => c.includes('Jenis kelamin: Perempuan'))).toBe(true);
    expect(flat).toContain('Perempuan (sampel kecil)');
    const means = rows(wb, 'Tipe_Pembeli').find(
      (r) => r[0] === 'Perempuan (sampel kecil)' && r[2] === 70,
    );
    expect(means).toBeTruthy();
    expect(rows(wb, 'Catatan').flat().join(' ')).toContain('dikecualikan');
  });
});
