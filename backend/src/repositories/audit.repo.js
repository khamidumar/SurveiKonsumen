import { camelRow } from '../db/rows.js';

export async function insertAudit(db, { actor, action, detail }) {
  await db.query('INSERT INTO audit_logs (actor, action, detail) VALUES ($1, $2, $3::jsonb)', [
    actor,
    action,
    detail === undefined ? null : JSON.stringify(detail),
  ]);
}

export async function findLatest(db, { actor, action }) {
  const { rows } = await db.query(
    `SELECT id, actor, action, detail, created_at FROM audit_logs
      WHERE actor = $1 AND action = $2 ORDER BY id DESC LIMIT 1`,
    [actor, action],
  );
  return camelRow(rows[0]);
}
