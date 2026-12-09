import { camelRow } from '../db/rows.js';

/** Simpan token reset baru (hash) dan batalkan token lama akun itu yang belum terpakai. */
export async function replaceToken(db, { adminUserId, tokenHash, expiresAt }) {
  await db.query(
    `UPDATE admin_password_resets SET used_at = now()
      WHERE admin_user_id = $1 AND used_at IS NULL`,
    [adminUserId],
  );
  await db.query(
    `INSERT INTO admin_password_resets (admin_user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [adminUserId, tokenHash, expiresAt],
  );
}

const SELECT_VALID = `SELECT r.id, r.admin_user_id, r.expires_at, a.email
    FROM admin_password_resets r
    JOIN admin_users a ON a.id = r.admin_user_id
   WHERE r.token_hash = $1 AND r.used_at IS NULL AND r.expires_at > now() AND a.is_active`;

/** Token yang masih berlaku (belum dipakai, belum kedaluwarsa, akun aktif) atau null. */
export async function findValid(db, tokenHash) {
  const { rows } = await db.query(SELECT_VALID, [tokenHash]);
  return camelRow(rows[0]);
}

/** Sama dengan findValid, tetapi mengunci baris token (dipakai di dalam transaksi). */
export async function findValidForUpdate(db, tokenHash) {
  const { rows } = await db.query(`${SELECT_VALID} FOR UPDATE OF r`, [tokenHash]);
  return camelRow(rows[0]);
}

/** Tandai semua token akun itu terpakai (token yang dipakai + sisa yang belum). */
export async function markAllUsed(db, adminUserId) {
  await db.query(
    `UPDATE admin_password_resets SET used_at = now()
      WHERE admin_user_id = $1 AND used_at IS NULL`,
    [adminUserId],
  );
}
