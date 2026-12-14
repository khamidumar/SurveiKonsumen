import { TENDENCY_DESCRIPTION } from '@survei/shared/profile/config.js';
import { describe, expect, it } from 'vitest';

import { buildRespondentSummary } from '../../lib/excel/summary-respondent.js';
import { buildDashboardSummary } from '../../lib/excel/summary-workbook.js';

const NOW = new Date('2026-12-12T03:00:00Z');
const rows = (wb, name) => {
  const out = [];
  wb.getWorksheet(name).eachRow({ includeEmpty: false }, (r) => out.push(r.values.slice(1)));
  return out;
};
const value = (list, label) => list.find((r) => r[0] === label)?.[1];
/** Nilai di kanan sebuah label, atau di bawahnya (kotak angka utama). */
const beside = (list, label) => {
  const row = list.find((r) => r.includes(label));
  return row?.[row.indexOf(label) + 1];
};
const below = (list, label) => {
  const i = list.findIndex((r) => r.includes(label));
  return list[i + 1]?.[list[i].indexOf(label)];
};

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
    type: { kind: 'SINGLE', codes: ['H'], label: 'Pemburu harga' },
    tendencies,
    kriteriaDominan: 'HARGA_MURAH',
  },
  order,
});

describe('buildRespondentSummary', () => {
  const ORDER = {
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
  };
  const build = (order, profile) => {
    const input = detail(order);
    Object.assign(input.profile, profile);
    return buildRespondentSummary({ exportedAt: NOW, detail: input });
  };
  const cellOf = (wb, sheet, text) => {
    let found = null;
    wb.getWorksheet(sheet).eachRow((row) =>
      row.eachCell((cell) => {
        if (!found && cell.value === text) found = cell;
      }),
    );
    return found;
  };

  it('uang integer berformat Rupiah, teks berbahaya diberi kutip, tanpa tanggal lahir', () => {
    const wb = build(ORDER);
    const overview = rows(wb, 'Ringkasan');
    expect(beside(overview, 'ID responden')).toBe('R-00007');
    expect(beside(overview, 'Nama')).toBe('Nama Rahasia');
    expect(beside(overview, 'Status')).toBe('Selesai');
    expect(beside(overview, 'Kriteria produk dominan')).toBe('Harga murah');
    expect(below(overview, 'Tipe pembeli')).toBe('Pemburu harga');
    expect(below(overview, 'Total bayar')).toBe(45000);
    expect(below(overview, 'Sisa saldo')).toBe(455000);
    const shop = rows(wb, 'Belanja');
    expect(beside(shop, 'Total bayar')).toBe(45000);
    expect(beside(shop, 'Total barang')).toBe(40000);
    expect(beside(shop, 'Kategori dominan')).toBe("'=Kategori");
    const item = shop.find((r) => r[0] === 'P1');
    expect(item.slice(1, 4)).toEqual(['\'=HYPERLINK("x")', "'+Aksesori", 'Harga murah']);
    expect(item.slice(4)).toEqual([2, 20000, 40000, 5000]);
    const total = shop.find((r) => r[0] === 'Total');
    expect([total[4], total[6], total[7]]).toEqual([2, 40000, 5000]);
    expect(cellOf(wb, 'Belanja', 455000).numFmt).toBe('"Rp "#,##0');
    expect(cellOf(wb, 'Ringkasan', 45000).numFmt).toBe('"Rp "#,##0');
    const everything = JSON.stringify(wb.worksheets.map((w) => rows(wb, w.name)));
    expect(everything).not.toContain('1995-05-05');
  });

  it('skor diurutkan dari tertinggi dengan tingkat dan batang; skor kosong di akhir', () => {
    const scores = { H: 83, K: 17, S: null, I: 50, W: 100, P: 0 };
    const wb = build(null, {
      type: { kind: 'SINGLE', codes: ['W'], label: 'Pembeli waspada' },
      tendencies: Object.fromEntries(Object.entries(scores).map(([c, score]) => [c, { score }])),
    });
    const list = rows(wb, 'Ringkasan');
    const head = list.findIndex((r) => r[0] === 'Kecenderungan');
    const table = list.slice(head + 1, head + 7);
    expect(table.map((r) => r[1])).toEqual([100, 83, 50, 17, 0, '-']);
    expect(table[0].slice(0, 4)).toEqual(['Pembeli waspada', 100, 'Tinggi', '██████████']);
    expect(table[2].slice(2, 4)).toEqual(['Sedang', '█████░░░░░']);
    expect(table[4].slice(2, 4)).toEqual(['Rendah', '░░░░░░░░░░']);
    expect(table[5].slice(2, 4)).toEqual(['-', '-']);
    expect(list.flat()).toContain(TENDENCY_DESCRIPTION.W);
  });

  it('tipe campuran: penjelasan kedua tipe ditulis beserta namanya', () => {
    const wb = build(null, {
      type: { kind: 'MIXED', codes: ['W', 'K'], label: 'Campuran' },
    });
    // Kotak angka utama cukup "Campuran" agar tidak terpotong; nama tipe ada di bawahnya.
    expect(below(rows(wb, 'Ringkasan'), 'Tipe pembeli')).toBe('Campuran');
    const flat = rows(wb, 'Ringkasan').flat();
    expect(flat).toContain(`Pembeli waspada: ${TENDENCY_DESCRIPTION.W}`);
    expect(flat).toContain(`Pencari kualitas dan kebutuhan: ${TENDENCY_DESCRIPTION.K}`);
  });

  it('kedua sheet diatur siap cetak A4', () => {
    const wb = build(ORDER);
    const [overview, shop] = wb.worksheets;
    expect(overview.pageSetup).toMatchObject({
      paperSize: 9,
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
    });
    expect(shop.pageSetup).toMatchObject({ paperSize: 9, orientation: 'landscape', fitToWidth: 1 });
    expect(shop.views[0].state).toBe('frozen');
  });

  it('belum checkout: angka belanja "-" dan sheet Belanja menyatakannya', () => {
    const wb = build(null);
    expect(below(rows(wb, 'Ringkasan'), 'Total bayar')).toBe('-');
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

  it('rapi: banner biru, judul kolom berwarna, siap cetak A4', () => {
    const wb = buildDashboardSummary(input([]));
    const sheet = wb.getWorksheet('Ringkasan');
    expect(sheet.getCell('A1').value).toBe('Rangkuman survei konsumen');
    expect(sheet.getCell('A1').fill.fgColor.argb).toBe('FF2F46C0');
    expect(sheet.pageSetup).toMatchObject({ paperSize: 9, fitToWidth: 1 });
    expect(value(rows(wb, 'Ringkasan'), 'Filter')).toBe('Jenis kelamin: Perempuan');
    let head = null;
    sheet.eachRow((row) => {
      if (!head && row.getCell(1).value === 'Keterangan') head = row;
    });
    expect(head.getCell(1).fill.fgColor.argb).toBe('FF2F46C0');
  });

  it('daftar responden (menu Data & Ekspor): nama aman formula, skor, tanda kosong', () => {
    const wb = buildDashboardSummary({
      ...input([]),
      filterLabel: 'Semua responden',
      flaggedNote: 'Data bermasalah ikut dihitung.',
      respondents: [
        {
          idResponden: 'R-00001',
          nama: '=HYPERLINK("x")',
          usia: 22,
          status: 'COMPLETED',
          typeLabel: 'Pemburu harga',
          tertinggi: { code: 'H', score: 72.5 },
          terendah: { code: 'W', score: 10 },
          kriteriaDominan: 'HARGA_MURAH',
        },
        {
          idResponden: 'R-00002',
          nama: 'Budi',
          usia: null,
          status: 'REGISTERED',
          typeLabel: 'Belum cukup data',
          tertinggi: null,
          terendah: null,
          kriteriaDominan: null,
        },
      ],
    });
    expect(wb.worksheets.map((w) => w.name)).toEqual([
      'Ringkasan',
      'Daftar_Responden',
      'Tipe_Pembeli',
      'Catatan',
    ]);
    const list = rows(wb, 'Daftar_Responden');
    expect(list[1]).toEqual([
      1,
      'R-00001',
      '\'=HYPERLINK("x")',
      22,
      'Selesai',
      'Pemburu harga',
      'Pemburu harga (72,5)',
      'Pembeli waspada (10)',
      'Harga murah',
    ]);
    expect(list[2].slice(0, 3)).toEqual([2, 'R-00002', 'Budi']);
    expect(list[2].slice(4)).toEqual(['Terdaftar', 'Belum cukup data', '-', '-', '-']);
    const sheet = wb.getWorksheet('Daftar_Responden');
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 });
    expect(sheet.getCell('A1').fill.fgColor.argb).toBe('FF2F46C0');
    expect(rows(wb, 'Catatan').flat().join(' ')).toContain('Data bermasalah ikut dihitung.');
  });
});
