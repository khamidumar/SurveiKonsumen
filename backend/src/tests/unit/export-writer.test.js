import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';

import ExcelJS from 'exceljs';

import { describe, expect, it } from 'vitest';

import { createCsvSink, createXlsxSink } from '../../lib/excel/export-writer.js';

/** Respons tiruan: `write` mengembalikan false sampai `drain` dipancarkan. */
function fakeResponse() {
  const res = new EventEmitter();
  res.chunks = [];
  res.destroyed = false;
  res.writableNeedDrain = false;
  res.write = (text) => {
    res.chunks.push(text);
    res.writableNeedDrain = true;
    return false;
  };
  res.emitDrain = () => {
    res.writableNeedDrain = false;
    res.emit('drain');
  };
  return res;
}

describe('createCsvSink', () => {
  it('flush tidak menggantung bila drain sudah terjadi sebelum flush dipanggil', async () => {
    const res = fakeResponse();
    const sink = createCsvSink(res, 'Kamus_Soal');
    sink.addSheet('Kamus_Soal', ['Kode']);
    // Buffer terkuras saat service masih menunggu query DB, sebelum flush.
    res.emitDrain();
    const outcome = await Promise.race([
      sink.flush().then(() => 'selesai'),
      new Promise((resolve) => {
        setTimeout(() => resolve('menggantung'), 200);
      }),
    ]);
    expect(outcome).toBe('selesai');
  });

  it('flush menunggu drain bila buffer masih penuh', async () => {
    const res = fakeResponse();
    const sink = createCsvSink(res, 'Kamus_Soal');
    sink.addSheet('Kamus_Soal', ['Kode']);
    let done = false;
    const pending = sink.flush().then(() => {
      done = true;
    });
    await Promise.resolve();
    expect(done).toBe(false);
    res.emitDrain();
    await pending;
    expect(done).toBe(true);
  });

  it('flush melempar EXPORT_ABORTED bila klien memutus unduhan', async () => {
    const res = fakeResponse();
    const sink = createCsvSink(res, 'Kamus_Soal');
    sink.addSheet('Kamus_Soal', ['Kode']);
    const pending = sink.flush();
    res.destroyed = true;
    res.emit('close');
    await expect(pending).rejects.toThrow('EXPORT_ABORTED');
  });
});

async function writeXlsx(build) {
  const stream = new PassThrough();
  const chunks = [];
  stream.on('data', (chunk) => chunks.push(chunk));
  const sink = createXlsxSink(stream);
  await build(sink);
  await sink.finish();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.concat(chunks));
  return wb;
}

describe('createXlsxSink (8 sheet rapi)', () => {
  it('header biru tebal, garis sel, Rupiah di kolom uang, lebar mengikuti isi', async () => {
    const longName = 'Nama produk yang cukup panjang sekali';
    const wb = await writeXlsx(async (sink) => {
      sink.addSheet('Transaksi_Belanja', ['ID_Responden', 'Total_Belanja', 'Daftar_Produk_Dibeli']);
      sink.addRow('Transaksi_Belanja', ['R-00001', 125000, longName]);
      await sink.flush();
    });
    const sheet = wb.getWorksheet('Transaksi_Belanja');
    const head = sheet.getCell('A1');
    expect(head.value).toBe('ID_Responden');
    expect(head.fill.fgColor.argb).toBe('FF2F46C0');
    expect(head.font).toMatchObject({ bold: true, color: { argb: 'FFFFFFFF' } });
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 });
    expect(sheet.autoFilter).toBeTruthy();
    const money = sheet.getCell('B2');
    expect(money.value).toBe(125000);
    expect(money.numFmt).toBe('"Rp "#,##0');
    expect(money.border.bottom.style).toBe('thin');
    expect(sheet.getCell('A2').numFmt).toBeUndefined();
    expect(sheet.getColumn(3).width).toBeGreaterThanOrEqual(longName.length);
    expect(sheet.getColumn(1).width).toBeLessThan(20);
  });

  it('lebar kolom dibatasi 60 dan sheet tanpa baris tetap punya header', async () => {
    const wb = await writeXlsx(async (sink) => {
      sink.addSheet('Log_Perilaku', ['ID_Responden', 'Meta']);
      sink.addSheet('Kamus_Soal', ['Kode', 'Teks']);
      sink.addRow('Kamus_Soal', ['Q1', 'x'.repeat(300)]);
    });
    expect(wb.getWorksheet('Log_Perilaku').getCell('B1').value).toBe('Meta');
    expect(wb.getWorksheet('Kamus_Soal').getColumn(2).width).toBe(60);
    expect(wb.getWorksheet('Kamus_Soal').getCell('B2').alignment.wrapText).toBe(true);
  });

  it('urutan sheet tetap urutan addSheet walau sheet belakang lebih dulu penuh', async () => {
    const wb = await writeXlsx(async (sink) => {
      sink.addSheet('Data_Responden', ['ID_Responden']);
      sink.addSheet('Log_Perilaku', ['ID_Responden']);
      for (let i = 0; i < 450; i += 1) sink.addRow('Log_Perilaku', [`R-${i}`]);
      sink.addRow('Data_Responden', ['R-1']);
    });
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Data_Responden', 'Log_Perilaku']);
    expect(wb.getWorksheet('Log_Perilaku').rowCount).toBe(451);
    expect(wb.getWorksheet('Data_Responden').getCell('A2').value).toBe('R-1');
  });
});
