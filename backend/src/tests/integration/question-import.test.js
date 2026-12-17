import { readFile } from 'node:fs/promises';

import { QUESTION_IMPORT_HEADERS } from '@survei/shared/validators/question-import.js';
import ExcelJS from 'exceljs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { resetImportTokenStoreForTest } from '../../lib/excel/import-token.js';
import { QUESTION_GUIDE_ROWS } from '../../lib/excel/templates.js';
import { nextAutoCode } from '../../services/question-import.service.js';
import { api, ensureAdmin, ORIGIN, resetLimits } from '../helpers/app.js';
import { insertRespondent, q } from '../helpers/db.js';
import { questionXlsx } from '../helpers/products.js';
import { resetQuestionsToSeed } from '../helpers/questions.js';

let admin;

function preview(buffer) {
  return api()
    .post('/api/admin/questions/import/preview')
    .set('Cookie', admin.cookie)
    .set('Origin', ORIGIN())
    .attach('file', buffer, 'soal.xlsx');
}

function commit(importToken, mode = 'validOnly') {
  return api()
    .post('/api/admin/questions/import/commit')
    .set('Cookie', admin.cookie)
    .set('Origin', ORIGIN())
    .send({ importToken, mode });
}

const row = (extra) => ({
  reverse_coded: 'tidak',
  attention_check: 'tidak',
  nilai_diharapkan: '',
  aktif: 'ya',
  ...extra,
});

async function questionsByCode(code) {
  const { rows } = await q('SELECT * FROM questions WHERE code = $1 ORDER BY version ASC', [code]);
  return rows;
}

beforeAll(async () => {
  admin = await ensureAdmin('admin-qimport@survei.test');
});
beforeEach(async () => {
  resetLimits();
  resetImportTokenStoreForTest();
  await resetQuestionsToSeed();
});
afterAll(resetQuestionsToSeed);

describe('Impor soal', () => {
  it('versi baru untuk soal berjawaban yang berubah, kode otomatis, soal di luar file tetap', async () => {
    const q01 = (await questionsByCode('Q01'))[0];
    const r = await insertRespondent();
    await q(
      'INSERT INTO answers (respondent_id, question_id, value, question_text_snap) VALUES ($1, $2, 4, $3)',
      [r.id, q01.id, q01.text],
    );

    const prev = await preview(
      await questionXlsx([
        row({ kode_soal: 'Q01', teks_soal: 'Teks baru berubah' }),
        row({ kode_soal: 'Q02', teks_soal: 'Teks Q02 diubah tanpa jawaban', label_1: 'Satu' }),
        row({
          kode_soal: '',
          teks_soal: 'Soal baru otomatis',
          attention_check: 'ya',
          nilai_diharapkan: '4',
        }),
      ]),
    );
    expect(prev.status).toBe(200);
    expect(prev.body.summary).toEqual({
      totalRows: 3,
      validCount: 3,
      errorCount: 0,
      newCount: 1,
      updateCount: 1,
      versionBumpCount: 1,
    });
    expect(prev.body.sampleValid.map((s) => [s.kode, s.action])).toEqual([
      ['Q01', 'version_bump'],
      ['Q02', 'update'],
      ['(otomatis)', 'new'],
    ]);
    expect(await questionsByCode('Q01')).toHaveLength(1);

    const res = await commit(prev.body.importToken);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, createdCount: 1, updatedCount: 1, versionedCount: 1 });

    const versions = await questionsByCode('Q01');
    expect(versions.map((v) => [v.version, v.is_current, v.is_active])).toEqual([
      [1, false, false],
      [2, true, true],
    ]);
    expect(versions[1].text).toBe('Teks baru berubah');

    const [q02] = await questionsByCode('Q02');
    expect(q02).toMatchObject({ text: 'Teks Q02 diubah tanpa jawaban', sort_order: 2 });
    expect(q02.labels).toEqual({ 1: 'Satu' });

    const [auto] = await questionsByCode('Q11');
    expect(auto).toMatchObject({
      text: 'Soal baru otomatis',
      is_attention_check: true,
      expected_value: 4,
      sort_order: 13,
    });

    const { rows: others } = await q(
      "SELECT count(*)::int AS n FROM questions WHERE code = 'Q10' AND is_current AND is_active AND deleted_at IS NULL",
    );
    expect(others[0].n).toBe(1);

    const { rows: audit } = await q(
      "SELECT detail FROM audit_logs WHERE action = 'ADMIN_IMPORT_QUESTIONS' ORDER BY id DESC LIMIT 1",
    );
    expect(audit[0].detail).toEqual({
      totalRows: 3,
      createdCount: 1,
      updatedCount: 1,
      versionedCount: 1,
      mode: 'validOnly',
    });
  });

  it('error per baris, duplikat kode, dan peringatan', async () => {
    const prev = await preview(
      await questionXlsx([
        row({ kode_soal: 'QX1', teks_soal: 'Sama' }),
        row({ kode_soal: 'QX1', teks_soal: 'Lain' }),
        row({ kode_soal: 'QX2', teks_soal: 'Sama' }),
        row({ kode_soal: 'QX3', teks_soal: '', aktif: 'mungkin' }),
        row({ kode_soal: 'QX4', teks_soal: 'Attention', attention_check: 'ya' }),
      ]),
    );
    expect(prev.body.summary).toMatchObject({ validCount: 2, errorCount: 3 });
    expect(prev.body.rowErrors.map((e) => e.rowNumber)).toEqual([3, 5, 6]);
    expect(prev.body.rowErrors[0].messages).toEqual(['Duplikat kode_soal "QX1" di dalam file.']);
    expect(prev.body.warnings).toEqual([
      'Teks soal duplikat di file: "sama..."',
      'Tidak ada soal attention check aktif dalam file impor.',
    ]);
    expect((await commit(prev.body.importToken, 'all')).body.error.code).toBe('HAS_ERRORS');
  });

  it('header teks_soal hilang -> INVALID_HEADERS', async () => {
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook();
    wb.addWorksheet('Soal').addRow(['kode_soal']);
    const res = await preview(Buffer.from(await wb.xlsx.writeBuffer()));
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({
      code: 'INVALID_HEADERS',
      message: 'Kolom wajib tidak ditemukan: teks_soal.',
    });
  });

  it('soal pilihan: jenis, bagian, opsi, opsi lain; opsi berubah pada soal berjawaban → versi baru', async () => {
    const choice = {
      kode_soal: 'CH1',
      jenis: 'pilihan',
      bagian: 'Bagian Impor',
      teks_soal: 'Pilih satu.',
      opsi_a: 'Satu',
      opsi_b: 'Dua',
      opsi_c: 'Lainnya',
      opsi_lain: 'C',
    };
    const first = await preview(await questionXlsx([row(choice)]));
    expect(first.body.summary).toMatchObject({ newCount: 1, errorCount: 0 });
    expect((await commit(first.body.importToken)).status).toBe(200);
    const [v1] = await questionsByCode('CH1');
    expect(v1).toMatchObject({
      type: 'CHOICE',
      section: 'Bagian Impor',
      options: ['Satu', 'Dua', 'Lainnya'],
      other_option: 3,
      labels: null,
    });

    const r = await insertRespondent();
    await q(
      'INSERT INTO answers (respondent_id, question_id, value, question_text_snap) VALUES ($1, $2, 1, $3)',
      [r.id, v1.id, v1.text],
    );
    const second = await preview(await questionXlsx([row({ ...choice, opsi_b: 'Dua (baru)' })]));
    expect(second.body.summary).toMatchObject({ versionBumpCount: 1 });
    await commit(second.body.importToken);
    const versions = await questionsByCode('CH1');
    expect(versions.map((v) => [v.version, v.is_current, v.options[1]])).toEqual([
      [1, false, 'Dua'],
      [2, true, 'Dua (baru)'],
    ]);
  });

  it('docs/instrumen/kuesioner-60.xlsx lolos pratinjau impor: 60 soal, 0 error', async () => {
    const file = await readFile(
      new URL('../../../../docs/instrumen/kuesioner-60.xlsx', import.meta.url),
    );
    const res = await preview(file);
    expect(res.status).toBe(200);
    expect(res.body.summary).toMatchObject({ totalRows: 60, validCount: 60, errorCount: 0 });
  });

  it('kuesioner-60.xlsx berstruktur seperti template: sheet Soal + Petunjuk, 60 soal berurutan', async () => {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(
      await readFile(new URL('../../../../docs/instrumen/kuesioner-60.xlsx', import.meta.url)),
    );
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Soal', 'Petunjuk']);
    const [soal, petunjuk] = wb.worksheets;
    expect(soal.getRow(1).values.slice(1)).toEqual(QUESTION_IMPORT_HEADERS);
    expect(soal.rowCount).toBe(61);
    expect(soal.getCell('A2').value).toBe('V01_1');
    const codes = [];
    soal.eachRow((row, i) => i > 1 && codes.push(row.getCell(1).value));
    expect(new Set(codes).size).toBe(60);
    // Teks instrumen tidak boleh berawalan karakter formula (berkas ini dibaca apa adanya oleh importer).
    soal.eachRow(
      (row, i) => i > 1 && expect(String(row.getCell(4).value)).not.toMatch(/^[=+\-@\t\r]/),
    );
    // Petunjuk memakai sumber yang sama dengan template unduhan.
    const guide = [];
    petunjuk.eachRow((row, i) => i > 1 && guide.push(row.values.slice(1)));
    expect(guide.slice(0, QUESTION_GUIDE_ROWS.length)).toEqual(QUESTION_GUIDE_ROWS);
  });

  it('template soal dapat diunduh', async () => {
    const res = await api().get('/api/admin/questions/import/template').set('Cookie', admin.cookie);
    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toContain('template-soal.xlsx');
  });
});

describe('nextAutoCode', () => {
  it('melewati kode terpakai dan memakai angka terbesar', () => {
    const taken = new Set(['Q13']);
    expect(nextAutoCode(['Q01', 'Q12', 'ABC'], taken)).toBe('Q14');
    expect(nextAutoCode(['Q01', 'Q12'], taken)).toBe('Q15');
    expect(nextAutoCode([], new Set())).toBe('Q01');
  });
});

describe('Impor soal: urutan dan kode terhapus', () => {
  const orderOf = async () => {
    const { rows } = await q(
      `SELECT code FROM questions WHERE is_current AND deleted_at IS NULL
        ORDER BY sort_order, created_at`,
    );
    return rows.map((r) => r.code);
  };

  it('file berisi satu soal tidak memindahkan soal itu ke urutan pertama', async () => {
    const before = await orderOf();
    const prev = await preview(
      await questionXlsx([row({ kode_soal: 'Q05', teks_soal: 'Perbaikan salah ketik' })]),
    );
    expect((await commit(prev.body.importToken)).body.updatedCount).toBe(1);
    expect(await orderOf()).toEqual(before);
  });

  it('sebagian soal: bertukar di antara posisi mereka sendiri, mengikuti urutan file', async () => {
    const expected = await orderOf();
    [expected[2], expected[6]] = [expected[6], expected[2]];
    const prev = await preview(
      await questionXlsx([
        row({ kode_soal: 'Q07', teks_soal: 'Tujuh' }),
        row({ kode_soal: 'Q03', teks_soal: 'Tiga' }),
      ]),
    );
    expect((await commit(prev.body.importToken)).status).toBe(200);
    expect(await orderOf()).toEqual(expected);
  });

  it('kode milik soal yang sudah dihapus dipakai lagi sebagai versi berikutnya', async () => {
    await q(
      "UPDATE questions SET deleted_at = now(), is_active = false, is_current = false WHERE code = 'Q04'",
    );
    const prev = await preview(
      await questionXlsx([row({ kode_soal: 'Q04', teks_soal: 'Q04 hidup lagi' })]),
    );
    expect(prev.body.summary.newCount).toBe(1);
    const res = await commit(prev.body.importToken);
    expect(res.status).toBe(200);
    expect((await questionsByCode('Q04')).map((v) => [v.version, v.is_current])).toEqual([
      [1, false],
      [2, true],
    ]);
  });
});

async function xlsxWith(headers, ...rows) {
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet('Soal');
  sheet.addRow(headers);
  for (const r of rows) sheet.addRow(r);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

describe('Impor soal: kolom yang tidak ada di file', () => {
  async function seedChoice() {
    const { rows } = await q(
      `INSERT INTO questions (code, version, text, sort_order, is_active, type, section, options, other_option)
       VALUES ('CH9', 1, 'Di mana Anda belanja?', 99, false, 'CHOICE', 'Kebiasaan', $1::jsonb, 3)
       RETURNING id`,
      [JSON.stringify(['Toko A', 'Toko B', 'Lainnya'])],
    );
    return rows[0].id;
  }

  it('jenis, opsi, bagian, dan status aktif soal lama dipertahankan', async () => {
    await seedChoice();
    const prev = await preview(
      await xlsxWith(['kode_soal', 'teks_soal'], ['CH9', 'Di mana Anda belanja online?']),
    );
    expect((await commit(prev.body.importToken)).status).toBe(200);
    const versions = await questionsByCode('CH9');
    expect(versions).toHaveLength(1);
    expect(versions[0]).toMatchObject({
      text: 'Di mana Anda belanja online?',
      type: 'CHOICE',
      section: 'Kebiasaan',
      options: ['Toko A', 'Toko B', 'Lainnya'],
      other_option: 3,
      is_active: false,
    });
  });

  it('teks sama pada soal berjawaban tidak membuat versi baru', async () => {
    const id = await seedChoice();
    const r = await insertRespondent();
    await q(
      `INSERT INTO answers (respondent_id, question_id, value, question_text_snap) VALUES ($1, $2, 1, 'x')`,
      [r.id, id],
    );
    const prev = await preview(
      await xlsxWith(['kode_soal', 'teks_soal'], ['CH9', 'Di mana Anda belanja?']),
    );
    expect(prev.body.summary).toMatchObject({ updateCount: 1, versionBumpCount: 0 });
    expect((await commit(prev.body.importToken)).status).toBe(200);
    expect(await questionsByCode('CH9')).toHaveLength(1);
  });

  it('label, reverse, dan attention soal Likert dipertahankan; label yang ada di file diperbarui', async () => {
    await q(
      `UPDATE questions SET labels = $1::jsonb, is_reverse_coded = true,
              is_attention_check = true, expected_value = 2 WHERE code = 'Q03'`,
      [JSON.stringify({ 1: 'Tidak pernah', 6: 'Selalu' })],
    );
    const prev = await preview(
      await xlsxWith(
        ['kode_soal', 'teks_soal', 'label_6'],
        ['Q03', 'Teks Q03 baru', 'Sangat sering'],
      ),
    );
    expect((await commit(prev.body.importToken)).status).toBe(200);
    const [q03] = await questionsByCode('Q03');
    expect(q03).toMatchObject({
      text: 'Teks Q03 baru',
      labels: { 1: 'Tidak pernah', 6: 'Sangat sering' },
      is_reverse_coded: true,
      is_attention_check: true,
      expected_value: 2,
    });
  });
});

describe('Impor soal: perubahan di antara pratinjau dan commit', () => {
  it('soal yang baru dijawab setelah pratinjau mendapat versi baru, bukan ditimpa', async () => {
    const [before] = await questionsByCode('Q02');
    const prev = await preview(
      await questionXlsx([row({ kode_soal: 'Q02', teks_soal: 'Q02 versi impor' })]),
    );
    expect(prev.body.summary.updateCount).toBe(1);
    const r = await insertRespondent();
    await q(
      'INSERT INTO answers (respondent_id, question_id, value, question_text_snap) VALUES ($1, $2, 4, $3)',
      [r.id, before.id, before.text],
    );

    const res = await commit(prev.body.importToken);
    expect(res.body).toMatchObject({ updatedCount: 0, versionedCount: 1 });
    const versions = await questionsByCode('Q02');
    expect(versions.map((v) => [v.version, v.text])).toEqual([
      [1, before.text],
      [2, 'Q02 versi impor'],
    ]);
  });

  it('soal yang dipensiunkan setelah pratinjau -> 409, versi historis tidak disentuh', async () => {
    const [before] = await questionsByCode('Q02');
    const prev = await preview(
      await questionXlsx([row({ kode_soal: 'Q02', teks_soal: 'Q02 versi impor' })]),
    );
    await q('UPDATE questions SET is_current = false, is_active = false WHERE id = $1', [
      before.id,
    ]);

    const res = await commit(prev.body.importToken);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
    expect((await questionsByCode('Q02')).map((v) => v.text)).toEqual([before.text]);
  });

  it('kode baru yang keburu dibuat admin lain setelah pratinjau -> 409', async () => {
    const prev = await preview(
      await questionXlsx([row({ kode_soal: 'NEW1', teks_soal: 'Dari file' })]),
    );
    await q(
      `INSERT INTO questions (code, version, text, sort_order) VALUES ('NEW1', 1, 'Dari admin lain', 50)`,
    );
    const res = await commit(prev.body.importToken);
    expect(res.status).toBe(409);
    expect((await questionsByCode('NEW1')).map((v) => v.text)).toEqual(['Dari admin lain']);
  });
});
