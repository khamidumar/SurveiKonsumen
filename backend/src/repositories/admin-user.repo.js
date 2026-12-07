import { camelRow } from '../db/rows.js';

const COLUMNS = `id, email, password_hash, must_change_password, failed_login_count,
  locked_until, created_at, updated_at`;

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

export async function setLoginFailure(db, id, { failedLoginCount, lockedUntil }) {
  await db.query(
    'UPDATE admin_users SET failed_login_count = $2, locked_until = $3 WHERE id = $1',
    [id, failedLoginCount, lockedUntil],
  );
}

export async function resetLoginFailures(db, email) {
  await db.query(
    'UPDATE admin_users SET failed_login_count = 0, locked_until = NULL WHERE email = $1',
    [email],
  );
}

export async function updatePassword(db, id, { passwordHash, mustChangePassword }) {
  await db.query(
    `UPDATE admin_users
        SET password_hash = $2, must_change_password = $3, failed_login_count = 0, locked_until = NULL
      WHERE id = $1`,
    [id, passwordHash, mustChangePassword],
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
           locked_until = NULL`,
    [email, passwordHash, mustChangePassword],
  );
}

export async function countByEmail(db, email) {
  const { rows } = await db.query('SELECT count(*)::int AS n FROM admin_users WHERE email = $1', [
    email,
  ]);
  return rows[0].n;
}
