import { getPool } from '../db/pool.js';
import { getLogger } from '../middleware/logger.js';
import { insertAudit } from '../repositories/audit.repo.js';

/** Catat audit log; kegagalan dicatat ke log tetapi tidak menggagalkan aksi. */
export async function createAuditLog(actor, action, detail, db = getPool()) {
  try {
    await insertAudit(db, { actor, action, detail });
  } catch (error) {
    getLogger().error({ action, code: error?.code }, '[audit] Gagal mencatat audit log');
  }
}
