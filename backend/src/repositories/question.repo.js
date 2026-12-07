import { camelRow } from '../db/rows.js';

export const QUESTION_COLUMNS = `id, code, version, is_current, text, sort_order, labels, is_active,
  is_reverse_coded, is_attention_check, expected_value, deleted_at, created_at`;

/** Baris DB -> objek soal domain. `sort_order` dikembalikan sebagai `order` (nama skema PRD). */
export function mapQuestion(row) {
  if (!row) return null;
  const q = camelRow(row);
  q.order = q.sortOrder;
  delete q.sortOrder;
  return q;
}

/** Seed: buat versi 1 bila (code, version=1) belum ada; data yang diubah admin tidak ditimpa. */
export async function insertSeedQuestion(db, q) {
  await db.query(
    `INSERT INTO questions (code, version, is_current, text, sort_order, labels, is_active,
       is_reverse_coded, is_attention_check, expected_value)
     VALUES ($1, 1, true, $2, $3, $4::jsonb, true, $5, $6, $7)
     ON CONFLICT (code, version) DO NOTHING`,
    [
      q.code,
      q.text,
      q.order,
      JSON.stringify(q.labels ?? null),
      q.isReverseCoded ?? false,
      q.isAttentionCheck ?? false,
      q.expectedValue ?? null,
    ],
  );
}

export async function countCurrent(db) {
  const { rows } = await db.query(
    'SELECT count(*)::int AS n FROM questions WHERE is_current = true',
  );
  return rows[0].n;
}

/** Jumlah soal aktif (versi lama & soal terhapus selalu is_active = false). */
export async function countActive(db) {
  const { rows } = await db.query(
    'SELECT count(*)::int AS n FROM questions WHERE is_active = true',
  );
  return rows[0].n;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** ID dari klien yang bukan UUID tidak mungkin ada; dicek dulu agar PG tidak error 22P02. */
export function isUuid(value) {
  return typeof value === 'string' && UUID_RE.test(value);
}

/** Soal yang tampil ke responden baru: current, aktif, belum dihapus. */
export async function listActiveCurrent(db) {
  const { rows } = await db.query(
    `SELECT ${QUESTION_COLUMNS} FROM questions
      WHERE is_current = true AND is_active = true AND deleted_at IS NULL
      ORDER BY sort_order ASC, created_at ASC`,
  );
  return rows.map(mapQuestion);
}

/** Soal berdasarkan ID (termasuk versi lama) yang belum dihapus. */
export async function listByIdsNotDeleted(db, ids) {
  const valid = ids.filter(isUuid);
  if (valid.length === 0) return [];
  const { rows } = await db.query(
    `SELECT ${QUESTION_COLUMNS} FROM questions WHERE id = ANY($1::uuid[]) AND deleted_at IS NULL`,
    [valid],
  );
  return rows.map(mapQuestion);
}

export async function findById(db, id, { forUpdate = false } = {}) {
  if (!isUuid(id)) return null;
  const { rows } = await db.query(
    `SELECT ${QUESTION_COLUMNS} FROM questions WHERE id = $1${forUpdate ? ' FOR UPDATE' : ''}`,
    [id],
  );
  return mapQuestion(rows[0]);
}

/** Admin: soal current yang belum dihapus + jumlah jawaban responden asli. */
export async function listForAdmin(db) {
  const { rows } = await db.query(
    `SELECT ${QUESTION_COLUMNS.replace(/(\w+)/g, 'q.$1')},
            (SELECT count(*)::int FROM answers a JOIN respondents r ON r.id = a.respondent_id
              WHERE a.question_id = q.id AND r.is_preview = false) AS answer_count
       FROM questions q
      WHERE q.is_current = true AND q.deleted_at IS NULL
      ORDER BY q.sort_order ASC, q.created_at ASC`,
  );
  return rows.map(mapQuestion);
}

export async function findCurrentByCode(db, code) {
  const { rows } = await db.query(
    `SELECT ${QUESTION_COLUMNS} FROM questions
      WHERE code = $1 AND is_current = true AND deleted_at IS NULL LIMIT 1`,
    [code],
  );
  return mapQuestion(rows[0]);
}

export async function countAnswers(db, questionId) {
  const { rows } = await db.query('SELECT count(*)::int AS n FROM answers WHERE question_id = $1', [
    questionId,
  ]);
  return rows[0].n;
}

/** Buat soal (versi berapa pun). `labels` undefined -> NULL. */
export async function insertQuestion(db, q) {
  const { rows } = await db.query(
    `INSERT INTO questions (code, version, is_current, text, sort_order, labels, is_active,
       is_reverse_coded, is_attention_check, expected_value)
     VALUES ($1, $2, true, $3, $4, $5::jsonb, $6, $7, $8, $9)
     RETURNING ${QUESTION_COLUMNS}`,
    [
      q.code,
      q.version,
      q.text,
      q.order,
      q.labels === undefined || q.labels === null ? null : JSON.stringify(q.labels),
      q.isActive,
      q.isReverseCoded,
      q.isAttentionCheck,
      q.expectedValue,
    ],
  );
  return mapQuestion(rows[0]);
}

/** Perbarui soal di tempat. `labels` undefined -> nilai lama dipertahankan. */
export async function updateQuestion(db, id, q) {
  const { rows } = await db.query(
    `UPDATE questions
        SET text = $2, sort_order = $3,
            labels = CASE WHEN $4::boolean THEN $5::jsonb ELSE labels END,
            is_active = $6, is_reverse_coded = $7, is_attention_check = $8, expected_value = $9
      WHERE id = $1
      RETURNING ${QUESTION_COLUMNS}`,
    [
      id,
      q.text,
      q.order,
      q.labels !== undefined,
      q.labels === undefined ? null : JSON.stringify(q.labels),
      q.isActive,
      q.isReverseCoded,
      q.isAttentionCheck,
      q.expectedValue,
    ],
  );
  return mapQuestion(rows[0]);
}

export async function retireVersion(db, id) {
  await db.query('UPDATE questions SET is_current = false, is_active = false WHERE id = $1', [id]);
}

export async function softDelete(db, id) {
  await db.query(
    `UPDATE questions SET deleted_at = now(), is_active = false, is_current = false WHERE id = $1`,
    [id],
  );
}

/** ID yang ada di antara `ids` dan masih current + belum dihapus. */
export async function countCurrentByIds(db, ids) {
  const valid = ids.filter(isUuid);
  if (valid.length !== ids.length) return 0;
  const { rows } = await db.query(
    `SELECT count(*)::int AS n FROM questions
      WHERE id = ANY($1::uuid[]) AND is_current = true AND deleted_at IS NULL`,
    [valid],
  );
  return rows[0].n;
}

/** Set sort_order = posisi (1-based) sesuai urutan `ids`. */
export async function applyOrder(db, ids) {
  await db.query(
    `UPDATE questions q SET sort_order = o.pos
       FROM unnest($1::uuid[]) WITH ORDINALITY AS o(id, pos)
      WHERE q.id = o.id`,
    [ids],
  );
}

/** Soal current belum dihapus + jumlah semua jawaban (untuk keputusan versi impor). */
export async function listCurrentWithAnswerCount(db) {
  const { rows } = await db.query(
    `SELECT ${QUESTION_COLUMNS.replace(/(\w+)/g, 'q.$1')},
            (SELECT count(*)::int FROM answers a WHERE a.question_id = q.id) AS answer_count
       FROM questions q
      WHERE q.is_current = true AND q.deleted_at IS NULL`,
  );
  return rows.map(mapQuestion);
}

/** Semua kode soal (termasuk versi lama & terhapus) untuk kode otomatis. */
export async function listAllCodes(db) {
  const { rows } = await db.query('SELECT DISTINCT code FROM questions');
  return rows.map((r) => r.code);
}

export async function maxCurrentOrder(db) {
  const { rows } = await db.query(
    `SELECT COALESCE(max(sort_order), 0)::int AS n FROM questions
      WHERE is_current = true AND deleted_at IS NULL`,
  );
  return rows[0].n;
}
