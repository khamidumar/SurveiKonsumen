import { EventEmitter } from 'node:events';

import { describe, expect, it } from 'vitest';

import { createCsvSink } from '../../lib/excel/export-writer.js';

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
