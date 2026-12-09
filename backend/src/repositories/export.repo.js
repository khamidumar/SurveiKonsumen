import { camelRow } from '../db/rows.js';
import { REAL_RESPONDENT } from './respondent.repo.js';

/** Klausa cakupan ekspor (selalu tanpa responden pratinjau). Nilai tetap, bukan input. */
export function scopeClause(scope, alias = 'r') {
  const base = `${alias}.${REAL_RESPONDENT}`;
  return scope === 'completed' ? `${base} AND ${alias}.status = 'COMPLETED'` : base;
}

const groupBy = (rows, key) => {
  const map = new Map();
  for (const row of rows) {
    const list = map.get(row[key]);
    if (list) list.push(row);
    else map.set(row[key], [row]);
  }
  return map;
};

/**
 * Kolom `Soal_<kode>`: kode soal yang punya jawaban dari responden asli, urut posisi
 * terendah lalu kode (satu kolom per kode walau ada beberapa versi). `hasOther` = salah satu
 * versinya punya opsi "lain" (kolom tambahan `Soal_<kode>_Lain`).
 */
export async function listAnsweredQuestionCodes(db) {
  const { rows } = await db.query(
    `SELECT q.code, bool_or(q.other_option IS NOT NULL) AS has_other FROM questions q
      WHERE EXISTS (SELECT 1 FROM answers a JOIN respondents r ON r.id = a.respondent_id
                     WHERE a.question_id = q.id AND r.${REAL_RESPONDENT})
      GROUP BY q.code
      ORDER BY min(q.sort_order), q.code`,
  );
  return rows.map((r) => ({ code: r.code, hasOther: r.has_other }));
}

export async function listRespondentBatch(db, scope, afterSeq, limit) {
  const { rows } = await db.query(
    `SELECT r.id, r.seq, r.nama, r.tanggal_lahir, r.usia, r.gender, r.pendapatan, r.paylater, r.status,
            r.started_at,
            r.survey_started_at, r.survey_done_at, r.shopping_start_at, r.finished_at,
            r.attention_passed, r.dup_flag
       FROM respondents r
      WHERE ${scopeClause(scope)} AND r.seq > $1
      ORDER BY r.seq ASC LIMIT $2`,
    [afterSeq, limit],
  );
  return rows.map(camelRow);
}

/**
 * Data turunan untuk satu batch responden. Setiap peta berkunci `respondentId`.
 */
export async function loadBatchDetails(db, respondentIds) {
  // Berurutan: satu client (transaksi snapshot) tidak boleh menjalankan query paralel.
  const results = [];
  for (const [text, values] of [
    [
      `SELECT a.respondent_id, q.code, q.type, a.value, a.other_text
         FROM answers a JOIN questions q ON q.id = a.question_id
        WHERE a.respondent_id = ANY($1::uuid[]) ORDER BY a.answered_at ASC`,
      [respondentIds],
    ],
    [
      `SELECT respondent_id, product_id, position, snapshot FROM product_displays
        WHERE respondent_id = ANY($1::uuid[]) ORDER BY position ASC`,
      [respondentIds],
    ],
    [
      `SELECT DISTINCT respondent_id, product_id FROM behavior_events
        WHERE respondent_id = ANY($1::uuid[]) AND type = 'PRODUCT_VIEW_OPEN'
          AND product_id IS NOT NULL`,
      [respondentIds],
    ],
    [
      `SELECT id, respondent_id, saldo_awal, total_belanja, total_ongkir, sisa_saldo, jumlah_item,
              kriteria_dominan, kategori_dominan
         FROM orders WHERE respondent_id = ANY($1::uuid[])`,
      [respondentIds],
    ],
    [
      `SELECT o.respondent_id, i.product_id, i.kode, i.grup, i.nama, i.kategori,
              i.kriteria, i.harga_normal, i.harga_final, i.qty, i.subtotal, i.ongkir, i.add_seq
         FROM order_items i JOIN orders o ON o.id = i.order_id
        WHERE o.respondent_id = ANY($1::uuid[]) ORDER BY i.add_seq ASC`,
      [respondentIds],
    ],
    [
      `SELECT respondent_id, count(*)::int AS n FROM behavior_events
        WHERE respondent_id = ANY($1::uuid[]) AND type = 'INSUFFICIENT_BALANCE'
        GROUP BY respondent_id`,
      [respondentIds],
    ],
  ]) {
    results.push(await db.query(text, values));
  }
  const [answers, displays, viewed, orders, items, insufficient] = results;
  const itemsByRespondent = groupBy(items.rows.map(camelRow), 'respondentId');
  return {
    answers: groupBy(answers.rows.map(camelRow), 'respondentId'),
    displays: groupBy(displays.rows.map(camelRow), 'respondentId'),
    viewed: groupBy(viewed.rows.map(camelRow), 'respondentId'),
    orders: new Map(
      orders.rows
        .map(camelRow)
        .map((o) => [o.respondentId, { ...o, items: itemsByRespondent.get(o.respondentId) ?? [] }]),
    ),
    insufficient: new Map(insufficient.rows.map((r) => [r.respondent_id, r.n])),
  };
}

/**
 * Event perilaku per batch, urut `server_ts` lalu `id` (cursor keyset). Kode produk diambil
 * dari snapshot katalog responden, lalu dari tabel produk bila tidak ada di katalog.
 * Cursor memakai `cursor_ts` (teks, presisi mikrodetik): `Date` JS hanya milidetik sehingga
 * cursor dari `server_ts` bisa mengulang baris yang sama tanpa henti.
 */
export async function listEventBatch(db, scope, cursor, limit) {
  const { rows } = await db.query(
    `SELECT e.id, e.server_ts, e.server_ts::text AS cursor_ts, e.type, e.qty, e.duration_ms, e.meta, r.seq,
            COALESCE(d.snapshot->>'kode', p.kode) AS kode_produk
       FROM behavior_events e
       JOIN respondents r ON r.id = e.respondent_id
       LEFT JOIN product_displays d
              ON d.respondent_id = e.respondent_id AND d.product_id = e.product_id
       LEFT JOIN products p ON p.id = e.product_id
      WHERE ${scopeClause(scope)}
        AND ($1::timestamptz IS NULL OR (e.server_ts, e.id) > ($1::timestamptz, $2::bigint))
      ORDER BY e.server_ts ASC, e.id ASC
      LIMIT $3`,
    [cursor?.serverTs ?? null, cursor?.id ?? 0, limit],
  );
  return rows.map(camelRow);
}

export async function listQuestionDictionary(db) {
  const { rows } = await db.query(
    `SELECT code, version, type, section, text, labels, options, other_option,
            is_reverse_coded, is_attention_check, expected_value, is_active, image_url, image_alt
       FROM questions ORDER BY code ASC, version ASC`,
  );
  return rows.map(camelRow);
}

export async function listProductDictionary(db) {
  const { rows } = await db.query(
    `SELECT kode, grup, nama, kategori, kriteria, harga_normal, harga_diskon, rating,
            jumlah_terjual, ongkir, is_active
       FROM products ORDER BY kode ASC`,
  );
  return rows.map(camelRow);
}
