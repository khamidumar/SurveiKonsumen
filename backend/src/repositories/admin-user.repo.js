import { camelRow } from '../db/rows.js';

const COLUMNS = `id, email, password_hash, must_change_password, failed_login_count,
  locked_until, is_active, session_version, created_by, last_login_at, created_at, updated_at`;

export async function findByEmail(db, email) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM admin_users WHERE email = $1`, [email]);
  return camelRow(rows[0]);
}

export async function findById(db, id) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM admin_users WHERE id = $1`, [id]);
  return camelRow(rows[0]);
}

/** Buat admin bila email belum ada; admin yang sudah ada tidak diubah. */
export async function insertIfMissing(db, { email, passwordHash, mustChangePassword = true }) {
  const { rowCount } = await db.query(
    `INSERT INTO admin_users (email, password_hash, must_change_password)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING`,
    [email, passwordHash, mustChangePassword],
  );
  return rowCount === 1;
}

/**
 * Catat satu login gagal secara atomik (hitungan dinaikkan di DB, jadi request paralel tidak
 * saling menimpa). Kegagalan ke-`threshold` mengunci akun sampai `lockUntil` dan mengembalikan
 * hitungan ke 0. Mengembalikan true bila kegagalan ini yang mengunci.
 */
export async function recordLoginFailure(db, id, { threshold, lockUntil }) {
  const { rows } = await db.query(
    `UPDATE admin_users
        SET failed_login_count =
              CASE WHEN failed_login_count + 1 >= $2 THEN 0 ELSE failed_login_count + 1 END,
            locked_until =
              CASE WHEN failed_login_count + 1 >= $2 THEN $3::timestamptz ELSE locked_until END
      WHERE id = $1
      RETURNING failed_login_count`,
    [id, threshold, lockUntil],
  );
  return rows[0]?.failed_login_count === 0;
}

export async function resetLoginFailures(db, email) {
  await db.query(
    'UPDATE admin_users SET failed_login_count = 0, locked_until = NULL WHERE email = $1',
    [email],
  );
}

/**
 * Ganti password dan hapus kunci login. `revokeSessions` menaikkan `session_version` sehingga
 * semua sesi JWT lama tidak berlaku. Mengembalikan `session_version` terbaru.
 */
export async function updatePassword(
  db,
  id,
  { passwordHash, mustChangePassword, revokeSessions = false },
) {
  const { rows } = await db.query(
    `UPDATE admin_users
        SET password_hash = $2, must_change_password = $3, failed_login_count = 0,
            locked_until = NULL,
            session_version = session_version + CASE WHEN $4 THEN 1 ELSE 0 END
      WHERE id = $1
      RETURNING session_version`,
    [id, passwordHash, mustChangePassword, revokeSessions],
  );
  return rows[0]?.session_version ?? null;
}

export async function touchLastLogin(db, id) {
  await db.query('UPDATE admin_users SET last_login_at = now() WHERE id = $1', [id]);
}

/** Daftar semua akun admin (aktif dulu, lalu urut email) beserta email pembuatnya. */
export async function listAll(db) {
  const { rows } = await db.query(
    `SELECT a.id, a.email, a.is_active, a.must_change_password, a.last_login_at, a.created_at,
            c.email AS created_by_email
       FROM admin_users a
       LEFT JOIN admin_users c ON c.id = a.created_by
      ORDER BY a.is_active DESC, a.email`,
  );
  return rows.map(camelRow);
}

/** Buat admin baru; null bila email sudah dipakai. */
export async function insertAdmin(db, { email, passwordHash, createdBy }) {
  const { rows } = await db.query(
    `INSERT INTO admin_users (email, password_hash, must_change_password, created_by)
     VALUES ($1, $2, true, $3)
     ON CONFLICT (email) DO NOTHING
     RETURNING ${COLUMNS}`,
    [email, passwordHash, createdBy],
  );
  return camelRow(rows[0]);
}

/** Kunci semua baris admin aktif (urut id agar bebas deadlock); kembalikan id-nya. */
export async function lockActiveIds(db) {
  const { rows } = await db.query(
    'SELECT id FROM admin_users WHERE is_active ORDER BY id FOR UPDATE',
  );
  return rows.map((r) => r.id);
}

export async function findByIdForUpdate(db, id) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM admin_users WHERE id = $1 FOR UPDATE`, [
    id,
  ]);
  return camelRow(rows[0]);
}

/** Aktif/nonaktifkan; penonaktifan juga mencabut semua sesi akun itu. */
export async function setActive(db, id, isActive) {
  await db.query(
    `UPDATE admin_users
        SET is_active = $2,
            session_version = session_version + CASE WHEN $2 THEN 0 ELSE 1 END
      WHERE id = $1`,
    [id, isActive],
  );
}

/** Khusus tes & e2e: pastikan admin ada dengan password tertentu dan tanpa paksa ganti. */
export async function upsertForTesting(db, { email, passwordHash, mustChangePassword = false }) {
  await db.query(
    `INSERT INTO admin_users (email, password_hash, must_change_password)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash,
           must_change_password = EXCLUDED.must_change_password,
           failed_login_count = 0,
           locked_until = NULL,
           is_active = true`,
    [email, passwordHash, mustChangePassword],
  );
}

export async function countByEmail(db, email) {
  const { rows } = await db.query('SELECT count(*)::int AS n FROM admin_users WHERE email = $1', [
    email,
  ]);
  return rows[0].n;
}
