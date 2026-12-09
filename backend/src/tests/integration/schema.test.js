import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { camelRow } from '../../db/rows.js';
import { insertRespondent, q } from '../helpers/db.js';

let respondentId;
let questionId;
let productId;

beforeAll(async () => {
  const r = await insertRespondent({ nama: 'Uji Skema' });
  respondentId = r.id;
  ({
    rows: [{ id: questionId }],
  } = await q(
    `INSERT INTO questions (code, text, sort_order) VALUES ('ZS01', 'Soal skema', 99) RETURNING id`,
  ));
  ({
    rows: [{ id: productId }],
  } = await q(
    `INSERT INTO products (kode, grup, nama, kategori, harga_normal, rating, jumlah_terjual, kriteria)
     VALUES ('ZS-P1', 'G-ZS', 'Produk Skema', 'Uji', 10000, 4.5, 10, 'HARGA_NORMAL') RETURNING id`,
  ));
});

afterAll(async () => {
  await q('DELETE FROM respondents WHERE id = $1', [respondentId]);
  await q('DELETE FROM answers WHERE question_id = $1', [questionId]);
  await q('DELETE FROM questions WHERE id = $1', [questionId]);
  await q('DELETE FROM products WHERE id = $1', [productId]);
});

describe('constraint unik skema', () => {
  it('menolak jawaban ganda untuk responden dan soal yang sama', async () => {
    const insert = () =>
      q(
        `INSERT INTO answers (respondent_id, question_id, value, question_text_snap) VALUES ($1, $2, 3, 'x')`,
        [respondentId, questionId],
      );
    await insert();
    await expect(insert()).rejects.toMatchObject({ code: '23505' });
  });

  it('menolak produk yang sama tampil dua kali untuk satu responden', async () => {
    await q(
      `INSERT INTO product_displays (respondent_id, product_id, position, snapshot)
       VALUES ($1, $2, 1, '{}'::jsonb)`,
      [respondentId, productId],
    );
    await expect(
      q(
        `INSERT INTO product_displays (respondent_id, product_id, position, snapshot)
         VALUES ($1, $2, 2, '{}'::jsonb)`,
        [respondentId, productId],
      ),
    ).rejects.toMatchObject({ code: '23505' });
  });

  it('menolak posisi tampil ganda untuk satu responden', async () => {
    await expect(
      q(
        `INSERT INTO product_displays (respondent_id, product_id, position, snapshot)
         VALUES ($1, gen_random_uuid(), 1, '{}'::jsonb)`,
        [respondentId],
      ),
    ).rejects.toMatchObject({ code: '23505' });
  });

  it('menolak produk keranjang ganda untuk satu responden', async () => {
    const insert = () =>
      q(`INSERT INTO cart_items (respondent_id, product_id, qty, add_seq) VALUES ($1, $2, 1, 1)`, [
        respondentId,
        productId,
      ]);
    await insert();
    await expect(insert()).rejects.toMatchObject({ code: '23505' });
  });

  it('menolak lebih dari satu order untuk satu responden (BR-05)', async () => {
    const insert = () =>
      q(
        `INSERT INTO orders (respondent_id, saldo_awal, total_belanja, sisa_saldo, jumlah_item)
         VALUES ($1, 100, 0, 100, 0)`,
        [respondentId],
      );
    await insert();
    await expect(insert()).rejects.toMatchObject({ code: '23505' });
  });

  it('CHECK constraint menolak Likert di luar 1–6 dan saldo negatif', async () => {
    const other = await insertRespondent();
    await expect(
      q(
        `INSERT INTO answers (respondent_id, question_id, value, question_text_snap) VALUES ($1, $2, 7, 'x')`,
        [other.id, questionId],
      ),
    ).rejects.toMatchObject({ code: '23514' });
    await expect(
      q('UPDATE respondents SET saldo_awal = -1 WHERE id = $1', [other.id]),
    ).rejects.toMatchObject({ code: '23514' });
    await expect(
      q(
        `INSERT INTO orders (respondent_id, saldo_awal, total_belanja, sisa_saldo, jumlah_item)
         VALUES ($1, 100, 150, -50, 1)`,
        [other.id],
      ),
    ).rejects.toMatchObject({ code: '23514' });
    await q('DELETE FROM respondents WHERE id = $1', [other.id]);
  });

  it('CHECK constraint pendapatan & paylater: hanya kode dikenal atau NULL (data lama)', async () => {
    const other = await insertRespondent();
    await q('UPDATE respondents SET pendapatan = $2, paylater = $3 WHERE id = $1', [
      other.id,
      '7_10JT',
      'PERNAH_BERHENTI',
    ]);
    await q('UPDATE respondents SET pendapatan = NULL, paylater = NULL WHERE id = $1', [other.id]);
    await expect(
      q("UPDATE respondents SET pendapatan = '2JT' WHERE id = $1", [other.id]),
    ).rejects.toMatchObject({ code: '23514' });
    await expect(
      q("UPDATE respondents SET paylater = 'YA' WHERE id = $1", [other.id]),
    ).rejects.toMatchObject({ code: '23514' });
    await q('DELETE FROM respondents WHERE id = $1', [other.id]);
  });

  it('CHECK constraint gender: hanya LAKI_LAKI, PEREMPUAN, atau NULL (data lama)', async () => {
    const other = await insertRespondent();
    for (const gender of ['LAKI_LAKI', 'PEREMPUAN', null]) {
      await q('UPDATE respondents SET gender = $2 WHERE id = $1', [other.id, gender]);
    }
    await expect(
      q("UPDATE respondents SET gender = 'LAINNYA' WHERE id = $1", [other.id]),
    ).rejects.toMatchObject({ code: '23514' });
    await q('DELETE FROM respondents WHERE id = $1', [other.id]);
  });

  it('kolom lama v1.7 tetap hilang; hanya respondents.gender yang kembali (migrasi 008)', async () => {
    const { rows } = await q(
      `SELECT table_name, column_name FROM information_schema.columns
        WHERE table_schema = 'public'
          AND column_name IN ('gender', 'gender_tag', 'is_dominant', 'dominant_ratio', 'catalog_size')`,
    );
    expect(rows).toEqual([{ table_name: 'respondents', column_name: 'gender' }]);
  });
});

describe('cascade saat responden dihapus', () => {
  it('menghapus jawaban, display, keranjang, order, item order, dan event', async () => {
    const r = await insertRespondent();
    await q(
      `INSERT INTO answers (respondent_id, question_id, value, question_text_snap) VALUES ($1, $2, 2, 'x')`,
      [r.id, questionId],
    );
    await q(
      `INSERT INTO product_displays (respondent_id, product_id, position, snapshot)
       VALUES ($1, $2, 1, '{}'::jsonb)`,
      [r.id, productId],
    );
    await q(
      `INSERT INTO cart_items (respondent_id, product_id, qty, add_seq) VALUES ($1, $2, 1, 1)`,
      [r.id, productId],
    );
    const {
      rows: [order],
    } = await q(
      `INSERT INTO orders (respondent_id, saldo_awal, total_belanja, sisa_saldo, jumlah_item)
       VALUES ($1, 100, 10, 90, 1) RETURNING id`,
      [r.id],
    );
    await q(
      `INSERT INTO order_items (order_id, product_id, kode, grup, nama, kategori, kriteria,
         harga_normal, harga_final, qty, subtotal, add_seq)
       VALUES ($1, $2, 'K', 'G', 'N', 'C', 'LAINNYA', 10, 10, 1, 10, 1)`,
      [order.id, productId],
    );
    await q(
      `INSERT INTO behavior_events (respondent_id, type, client_ts) VALUES ($1, 'STAGE_ENTER', now())`,
      [r.id],
    );

    await q('DELETE FROM respondents WHERE id = $1', [r.id]);

    const counts = await q(
      `SELECT
         (SELECT count(*)::int FROM answers WHERE respondent_id = $1) AS a,
         (SELECT count(*)::int FROM product_displays WHERE respondent_id = $1) AS d,
         (SELECT count(*)::int FROM cart_items WHERE respondent_id = $1) AS c,
         (SELECT count(*)::int FROM orders WHERE respondent_id = $1) AS o,
         (SELECT count(*)::int FROM order_items WHERE order_id = $2) AS oi,
         (SELECT count(*)::int FROM behavior_events WHERE respondent_id = $1) AS e`,
      [r.id, order.id],
    );
    expect(counts.rows[0]).toEqual({ a: 0, d: 0, c: 0, o: 0, oi: 0, e: 0 });
  });
});

describe('pemetaan tipe PostgreSQL -> JS', () => {
  it('DATE tetap string YYYY-MM-DD, NUMERIC jadi number, BIGINT jadi string', async () => {
    const r = await insertRespondent({ tanggal_lahir: '1999-12-31' });
    const { rows } = await q(
      `SELECT r.tanggal_lahir, p.rating,
              (SELECT id FROM behavior_events ORDER BY id DESC LIMIT 1) AS any_event,
              r.question_order, r.started_at
         FROM respondents r CROSS JOIN products p
        WHERE r.id = $1 AND p.id = $2`,
      [r.id, productId],
    );
    const row = camelRow(rows[0]);
    expect(row.tanggalLahir).toBe('1999-12-31');
    expect(row.rating).toBe(4.5);
    expect(row.startedAt).toBeInstanceOf(Date);
    const ev = await q(
      `INSERT INTO behavior_events (respondent_id, type, client_ts) VALUES ($1, 'STAGE_ENTER', now()) RETURNING id`,
      [r.id],
    );
    expect(typeof ev.rows[0].id).toBe('string');
    await q('DELETE FROM respondents WHERE id = $1', [r.id]);
  });

  it('JSONB array disimpan sebagai JSON (bukan array PostgreSQL) bila memakai JSON.stringify', async () => {
    const order = ['a', 'b', 'c'];
    const r = await insertRespondent({ question_order: order });
    const { rows } = await q(
      'SELECT question_order, jsonb_typeof(question_order) AS t FROM respondents WHERE id = $1',
      [r.id],
    );
    expect(rows[0].t).toBe('array');
    expect(rows[0].question_order).toEqual(order);
    await q('DELETE FROM respondents WHERE id = $1', [r.id]);
  });

  it('seq responden bertambah dan unik', async () => {
    const a = await insertRespondent();
    const b = await insertRespondent();
    expect(b.seq).toBeGreaterThan(a.seq);
    await q('DELETE FROM respondents WHERE id = ANY($1::uuid[])', [[a.id, b.id]]);
  });

  it('camelRow mengubah snake_case menjadi camelCase', () => {
    expect(camelRow({ saldo_awal: 1, is_preview: false, survey_started_at: null })).toEqual({
      saldoAwal: 1,
      isPreview: false,
      surveyStartedAt: null,
    });
  });

  it('trigger memperbarui updated_at saat baris diubah', async () => {
    const before = await q('SELECT updated_at FROM products WHERE id = $1', [productId]);
    await new Promise((r) => setTimeout(r, 20));
    await q('UPDATE products SET nama = nama WHERE id = $1', [productId]);
    const after = await q('SELECT updated_at FROM products WHERE id = $1', [productId]);
    expect(after.rows[0].updated_at.getTime()).toBeGreaterThan(before.rows[0].updated_at.getTime());
  });
});
