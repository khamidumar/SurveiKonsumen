import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import * as settingsRepo from '../repositories/setting.repo.js';
import { createAuditLog } from './audit.service.js';

function present(row) {
  return { id: 1, ...row };
}

export async function getSettings() {
  return present(await settingsRepo.getSettings(getPool()));
}

/** Simpan pengaturan + audit nilai lama -> baru (PRD §6.3). */
export async function updateSettings(session, input) {
  const { before, after } = await withTransaction(async (client) => {
    const prev = await settingsRepo.getSettings(client, { forUpdate: true });
    const next = await settingsRepo.updateSettings(client, input);
    return { before: present(prev), after: present(next) };
  });
  await createAuditLog(session.email, 'ADMIN_UPDATE_SETTINGS', { before, after });
  return after;
}
