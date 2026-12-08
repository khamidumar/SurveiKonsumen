import { PREVIEW_PROFILE } from '@survei/shared/constants.js';
import { formatRespondentId } from '@survei/shared/format.js';

import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import { generateDeviceId } from '../lib/device.js';
import * as repo from '../repositories/admin-respondent.repo.js';
import * as settingsRepo from '../repositories/setting.repo.js';
import { createAuditLog } from './audit.service.js';
import { register, skipSurveyForPreview } from './respondent.service.js';

const START_PATH = { START: '/mulai', SURVEY: '/survei', SHOP: '/belanja' };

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

/**
 * Mulai pratinjau (FR-A-50, v1.16). START = isi data diri sendiri. SURVEY/SHOP = responden
 * pratinjau dibuat otomatis dengan `PREVIEW_PROFILE`; SHOP melompati survei tanpa jawaban.
 * Mengembalikan `sessionToken` (null untuk START) dan `startPath`.
 */
export async function startPreview(admin, { stage, ip, userAgent }) {
  let sessionToken = null;
  if (stage !== 'START') {
    const { saldoAwal } = await settingsRepo.getSettings(getPool());
    const created = await register({
      input: PREVIEW_PROFILE,
      ip,
      userAgent,
      // Perangkat baru per pratinjau: pratinjau tidak pernah ikut deteksi duplikat (FR-A-52).
      deviceId: generateDeviceId(),
      isPreview: true,
      saldoAwal,
    });
    sessionToken = created.sessionToken;
    if (stage === 'SHOP') await skipSurveyForPreview(created.body.respondent.id, saldoAwal);
  }
  await createAuditLog(admin.email, 'ADMIN_PREVIEW_START', { stage });
  return { sessionToken, startPath: START_PATH[stage] };
}

/** FR-A-54: hapus hanya responden pratinjau beserta turunannya. */
export async function purgePreview(admin) {
  const deleted = await withTransaction((client) =>
    repo.purgeRespondents(client, { onlyPreview: true }),
  );
  await createAuditLog(admin.email, 'ADMIN_PURGE_PREVIEW', { confirmation: 'HAPUS', deleted });
  return { ok: true, deleted };
}
