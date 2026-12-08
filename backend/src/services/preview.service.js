import { formatRespondentId } from '@survei/shared/format.js';

import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import * as repo from '../repositories/admin-respondent.repo.js';
import { createAuditLog } from './audit.service.js';

/** Responden pratinjau terbaru (maks 100) untuk menu Pratinjau. */
export async function listPreviewRespondents() {
  const rows = await repo.listPreviewRespondents(getPool(), { limit: 100 });
  return {
    items: rows.map((r) => ({
      id: r.id,
      idResponden: formatRespondentId(r.seq),
      nama: r.nama,
      status: r.status,
      startedAt: r.startedAt,
      finishedAt: r.finishedAt,
    })),
  };
}

export async function auditPreviewStart(admin) {
  await createAuditLog(admin.email, 'ADMIN_PREVIEW_START', {});
}

/** FR-A-54: hapus hanya responden pratinjau beserta turunannya. */
export async function purgePreview(admin) {
  const deleted = await withTransaction((client) =>
    repo.purgeRespondents(client, { onlyPreview: true }),
  );
  await createAuditLog(admin.email, 'ADMIN_PURGE_PREVIEW', { confirmation: 'HAPUS', deleted });
  return { ok: true, deleted };
}
