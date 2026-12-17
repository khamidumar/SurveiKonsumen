import { camelRow, likePattern } from '../db/rows.js';
import { isUuid } from './question.repo.js';
import { REAL_RESPONDENT } from './respondent.repo.js';

/** Daftar putih sortir: nama field API → kolom SQL. */
const SORT_COLUMNS = {
  startedAt: 'started_at',
  surveyDoneAt: 'survey_done_at',
  finishedAt: 'finished_at',
  nama: 'nama',
  usia: 'usia',
  status: 'status',
};

/** WHERE + parameter dari filter yang sudah divalidasi Zod. */
function buildWhere(filter) {
  const clauses = [REAL_RESPONDENT];
  const params = [];
  const add = (sql, value) => {
    params.push(value);
    clauses.push(sql.replace('?', `$${params.length}`));
  };
  if (filter.status) add('status = ?', filter.status);
  if (filter.gender) add('gender = ?', filter.gender);
  if (filter.q) add("nama ILIKE ? ESCAPE '\\'", likePattern(filter.q));
  if (filter.startedFrom) add('started_at >= ?', filter.startedFrom);
  if (filter.startedTo) add('started_at <= ?', filter.startedTo);
  return { where: clauses.join(' AND '), params };
}

export async function listRespondents(db, filter) {
  const { where, params } = buildWhere(filter);
  const column = SORT_COLUMNS[filter.sort] ?? 'started_at';
  const direction = filter.order === 'asc' ? 'ASC' : 'DESC';
  const offset = (filter.page - 1) * filter.pageSize;
  const [count, list] = await Promise.all([
    db.query(`SELECT count(*)::int AS total FROM respondents WHERE ${where}`, params),
    db.query(
      `SELECT id, seq, nama, usia, status, started_at, survey_done_at, finished_at,
              dup_flag, attention_passed,
              (SELECT count(*)::int FROM answers a JOIN questions q ON q.id = a.question_id
                WHERE a.respondent_id = respondents.id AND q.deleted_at IS NULL)
                AS answered_count,
              CASE WHEN jsonb_typeof(question_order) = 'array' THEN
                (SELECT count(*)::int FROM questions q
                  WHERE q.deleted_at IS NULL
                    AND q.id::text IN (SELECT jsonb_array_elements_text(question_order)))
              ELSE (SELECT count(*)::int FROM questions WHERE is_active = true)
              END AS total_questions,
              (SELECT o.kriteria_dominan FROM orders o WHERE o.respondent_id = respondents.id)
                AS kriteria_dominan
         FROM respondents WHERE ${where}
        ORDER BY ${column} ${direction} NULLS LAST, id ASC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, filter.pageSize, offset],
    ),
  ]);
  return { total: count.rows[0].total, items: list.rows.map(camelRow) };
}

/** Responden pratinjau terbaru (menu Pratinjau). */
export async function listPreviewRespondents(db, { limit }) {
  const { rows } = await db.query(
    `SELECT id, seq, nama, status, started_at, finished_at
       FROM respondents WHERE is_preview = true
      ORDER BY started_at DESC, id ASC LIMIT $1`,
    [limit],
  );
  return rows.map(camelRow);
}

/** Detail lengkap satu responden (termasuk pratinjau); null bila tidak ada / id bukan UUID. */
export async function findRespondentDetail(db, id) {
  if (!isUuid(id)) return null;
  const { rows } = await db.query(
    `SELECT id, seq, nama, tanggal_lahir, usia, gender, pendapatan, paylater, status, saldo_awal, attention_passed,
            dup_flag, is_preview, started_at, survey_started_at, survey_done_at, shopping_start_at,
            finished_at, last_active_at
       FROM respondents WHERE id = $1`,
    [id],
  );
  if (!rows[0]) return null;
  const [answers, displays, cart, order, events] = await Promise.all([
    db.query(
      `SELECT a.question_id, q.code, q.version, q.sort_order, q.type, q.options, q.is_reverse_coded,
              a.question_text_snap, a.value, a.other_text, a.answered_at
         FROM answers a JOIN questions q ON q.id = a.question_id
        WHERE a.respondent_id = $1 ORDER BY q.sort_order ASC, a.answered_at ASC`,
      [id],
    ),
    db.query(
      `SELECT product_id, position, snapshot FROM product_displays
        WHERE respondent_id = $1 ORDER BY position ASC`,
      [id],
    ),
    db.query(
      `SELECT product_id, qty, add_seq, first_added_at FROM cart_items
        WHERE respondent_id = $1 ORDER BY add_seq ASC`,
      [id],
    ),
    db.query(
      `SELECT id, saldo_awal, total_belanja, total_ongkir, sisa_saldo, jumlah_item,
              kriteria_dominan, kategori_dominan, created_at
         FROM orders WHERE respondent_id = $1`,
      [id],
    ),
    db.query(
      `SELECT id, type, product_id, qty, duration_ms, meta, client_ts, server_ts
         FROM behavior_events WHERE respondent_id = $1 ORDER BY server_ts ASC, id ASC`,
      [id],
    ),
  ]);
  let orderRow = order.rows[0] ? camelRow(order.rows[0]) : null;
  if (orderRow) {
    const { rows: items } = await db.query(
      `SELECT product_id, kode, grup, nama, kategori, kriteria, harga_normal,
              harga_final, qty, subtotal, ongkir, add_seq
         FROM order_items WHERE order_id = $1 ORDER BY add_seq ASC`,
      [orderRow.id],
    );
    orderRow = { ...orderRow, items: items.map(camelRow) };
  }
  return {
    respondent: camelRow(rows[0]),
    answers: answers.rows.map(camelRow),
    displays: displays.rows.map(camelRow),
    cart: cart.rows.map(camelRow),
    order: orderRow,
    events: events.rows.map(camelRow),
  };
}

/**
 * Hapus responden yang cocok `onlyPreview` beserta seluruh turunannya (ON DELETE CASCADE).
 * Wajib di dalam transaksi: tabel `respondents` dikunci EXCLUSIVE agar registrasi/autosave
 * (yang memeriksa FK ke respondents) menunggu, sehingga jumlah yang dicatat = yang dihapus.
 */
export async function purgeRespondents(db, { onlyPreview }) {
  await db.query('LOCK TABLE respondents IN EXCLUSIVE MODE');
  const filter = onlyPreview ? 'WHERE is_preview = true' : '';
  const sub = `SELECT id FROM respondents ${filter}`;
  const { rows } = await db.query(
    `SELECT (SELECT count(*)::int FROM respondents ${filter}) AS respondents,
            (SELECT count(*)::int FROM answers WHERE respondent_id IN (${sub})) AS answers,
            (SELECT count(*)::int FROM product_displays WHERE respondent_id IN (${sub}))
              AS product_displays,
            (SELECT count(*)::int FROM cart_items WHERE respondent_id IN (${sub})) AS cart_items,
            (SELECT count(*)::int FROM orders WHERE respondent_id IN (${sub})) AS orders,
            (SELECT count(*)::int FROM behavior_events WHERE respondent_id IN (${sub}))
              AS behavior_events`,
  );
  await db.query(`DELETE FROM respondents ${filter}`);
  return camelRow(rows[0]);
}

/**
 * Hapus responden asli (bukan pratinjau) menurut id beserta turunannya (ON DELETE CASCADE).
 * Jumlah dihitung sebelum DELETE dalam transaksi yang sama; id yang tidak ada diabaikan.
 */
export async function deleteRespondentsByIds(db, ids) {
  const sub = `SELECT id FROM respondents WHERE id = ANY($1::uuid[]) AND ${REAL_RESPONDENT}`;
  const { rows } = await db.query(
    `SELECT (SELECT count(*)::int FROM (${sub}) r) AS respondents,
            (SELECT count(*)::int FROM answers WHERE respondent_id IN (${sub})) AS answers,
            (SELECT count(*)::int FROM product_displays WHERE respondent_id IN (${sub}))
              AS product_displays,
            (SELECT count(*)::int FROM cart_items WHERE respondent_id IN (${sub})) AS cart_items,
            (SELECT count(*)::int FROM orders WHERE respondent_id IN (${sub})) AS orders,
            (SELECT count(*)::int FROM behavior_events WHERE respondent_id IN (${sub}))
              AS behavior_events`,
    [ids],
  );
  await db.query(`DELETE FROM respondents WHERE id = ANY($1::uuid[]) AND ${REAL_RESPONDENT}`, [
    ids,
  ]);
  return camelRow(rows[0]);
}
