import { camelRow } from '../db/rows.js';

/** Satu-satunya klausa "hanya responden penelitian asli" (pratinjau dikecualikan). */
export const REAL_RESPONDENT = 'is_preview = false';

export const RESPONDENT_COLUMNS = `id, seq, token_hash, resume_code, nama, tanggal_lahir, usia, gender, pendapatan,
  paylater, status, seed, saldo_awal, question_order, attention_passed, ip_hash, ua_hash, dup_flag, is_preview,
  started_at, survey_started_at, survey_done_at, shopping_start_at, finished_at, last_active_at`;

export function mapRespondent(row) {
  return camelRow(row);
}

/** Ringkasan dashboard admin (tanpa responden pratinjau). */
export async function dashboardStats(db) {
  const { rows } = await db.query(
    `SELECT count(*)::int AS total,
            count(*) FILTER (WHERE status = 'COMPLETED')::int AS completed,
            count(*) FILTER (WHERE dup_flag)::int AS dup_flag,
            count(*) FILTER (WHERE attention_passed = false)::int AS attention_failed,
            round(avg(greatest(0, round(extract(epoch FROM finished_at - started_at))))
                  FILTER (WHERE finished_at IS NOT NULL))::int AS avg_duration_seconds
       FROM respondents
      WHERE ${REAL_RESPONDENT}`,
  );
  const { rows: byStatus } = await db.query(
    `SELECT status, count(*)::int AS count FROM respondents
      WHERE ${REAL_RESPONDENT} GROUP BY status ORDER BY status`,
  );
  return { ...camelRow(rows[0]), byStatus };
}

const SESSION_COLUMNS = 'id, nama, usia, status, resume_code, saldo_awal, is_preview';

export async function findByTokenHash(db, tokenHash) {
  const { rows } = await db.query(
    `SELECT ${SESSION_COLUMNS} FROM respondents WHERE token_hash = $1`,
    [tokenHash],
  );
  return camelRow(rows[0]);
}

export async function findByResumeCode(db, resumeCode) {
  const { rows } = await db.query('SELECT id, status FROM respondents WHERE resume_code = $1', [
    resumeCode,
  ]);
  return camelRow(rows[0]);
}

/** Jumlah responden asli yang mendaftar dari perangkat yang sama (hash cookie `sv_device`). */
export async function countDeviceDuplicates(db, deviceHash) {
  const { rows } = await db.query(
    `SELECT count(*)::int AS n FROM respondents
      WHERE device_hash = $1 AND ${REAL_RESPONDENT}`,
    [deviceHash],
  );
  return rows[0].n;
}

export async function flagDeviceDuplicates(db, { deviceHash, exceptId }) {
  await db.query(
    `UPDATE respondents SET dup_flag = true
      WHERE device_hash = $1 AND id <> $2 AND ${REAL_RESPONDENT}`,
    [deviceHash, exceptId],
  );
}

export async function insertRegistered(db, r) {
  const { rows } = await db.query(
    `INSERT INTO respondents (nama, tanggal_lahir, usia, pendapatan, paylater, status, seed,
                              saldo_awal, resume_code, token_hash, ip_hash, ua_hash, dup_flag,
                              is_preview, device_hash, gender)
     VALUES ($1, $2, $3, $4, $13, 'SURVEYING', $12, $5, $6, $7, $8, $9, $10, $11, $14, $15)
     RETURNING id, nama, usia, status, resume_code`,
    [
      r.nama,
      r.tanggalLahir,
      r.usia,
      r.pendapatan,
      r.saldoAwal,
      r.resumeCode,
      r.tokenHash,
      r.ipHash,
      r.uaHash,
      r.dupFlag,
      r.isPreview,
      r.seed,
      r.paylater,
      r.deviceHash,
      r.gender,
    ],
  );
  return camelRow(rows[0]);
}

export async function replaceToken(db, id, tokenHash) {
  await db.query('UPDATE respondents SET token_hash = $2, last_active_at = now() WHERE id = $1', [
    id,
    tokenHash,
  ]);
}

/**
 * Catat aktivitas dengan presisi 1 menit: autosave terjadi tiap beberapa detik, dan menulis
 * baris responden di setiap autosave menggandakan commit (fsync) tanpa menambah informasi.
 */
export async function touchLastActive(db, id) {
  await db.query(
    `UPDATE respondents SET last_active_at = now()
      WHERE id = $1 AND (last_active_at IS NULL OR last_active_at < now() - interval '1 minute'
                         OR closed_at >= last_active_at)`,
    [id],
  );
}

export async function findSurveyState(db, id) {
  const { rows } = await db.query(
    'SELECT question_order, survey_started_at, seed, status, is_preview FROM respondents WHERE id = $1',
    [id],
  );
  return camelRow(rows[0]);
}

/** Bekukan urutan soal (hanya bila belum ada), catat waktu mulai; kembalikan urutan tersimpan. */
export async function freezeQuestionOrder(db, id, orderedIds) {
  const { rows } = await db.query(
    `UPDATE respondents
        SET question_order = COALESCE(question_order, $2::jsonb),
            survey_started_at = COALESCE(survey_started_at, now())
      WHERE id = $1
      RETURNING question_order`,
    [id, JSON.stringify(orderedIds)],
  );
  return rows[0]?.question_order ?? orderedIds;
}

export async function markSurveyStarted(db, id) {
  await db.query(
    'UPDATE respondents SET survey_started_at = COALESCE(survey_started_at, now()) WHERE id = $1',
    [id],
  );
}

/** SURVEYING -> SHOPPING secara atomik. Mengembalikan true bila baris ini yang berpindah. */
export async function completeSurvey(db, id, { saldoAwal, attentionPassed }) {
  const { rowCount } = await db.query(
    `UPDATE respondents
        SET status = 'SHOPPING', saldo_awal = $2, survey_done_at = now(),
            attention_passed = $3, last_active_at = now()
      WHERE id = $1 AND status = 'SURVEYING'`,
    [id, saldoAwal, attentionPassed],
  );
  return rowCount > 0;
}

export async function findStatus(db, id) {
  const { rows } = await db.query('SELECT status FROM respondents WHERE id = $1', [id]);
  return rows[0]?.status ?? null;
}

/**
 * Responden asli yang belum selesai dan belum "dianggap selesai": tidak ditutup admin sejak
 * aktivitas terakhirnya, dan belum diam lebih lama dari `auto_close_days` (0 = tanpa batas).
 */
const STILL_OPEN = `${REAL_RESPONDENT} AND status <> 'COMPLETED'
  AND (closed_at IS NULL OR closed_at < last_active_at)
  AND NOT EXISTS (
    SELECT 1 FROM settings s
     WHERE s.id = 1 AND s.auto_close_days > 0
       AND last_active_at < now() - s.auto_close_days * interval '1 day')`;

/** Yang masih mengisi survei: peringatan di halaman soal admin. */
export async function countActive(db) {
  const { rows } = await db.query(
    `SELECT count(*)::int AS n FROM respondents WHERE status = 'SURVEYING' AND ${STILL_OPEN}`,
  );
  return rows[0].n;
}

/** Jumlah yang akan terkena tombol "Selesaikan semua" (survei maupun belanja). */
export async function countUnfinished(db) {
  const { rows } = await db.query(
    `SELECT count(*)::int AS n FROM respondents WHERE ${STILL_OPEN}`,
  );
  return rows[0].n;
}

/** Anggap selesai semua yang masih terbuka; status dan data lain tidak disentuh. */
export async function closeUnfinished(db) {
  const { rowCount } = await db.query(
    `UPDATE respondents SET closed_at = now() WHERE ${STILL_OPEN}`,
  );
  return rowCount;
}
