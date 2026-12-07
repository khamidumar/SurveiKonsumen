import { isClientEventType } from '@survei/shared/constants.js';

import { getPool } from '../db/pool.js';
import { apiError } from '../lib/api-error.js';
import { insertEvents } from '../repositories/behavior-event.repo.js';
import { findCatalogProductIds } from '../repositories/shop.repo.js';

const ACTIVE_STATUSES = new Set(['SURVEYING', 'SHOPPING']);
const PRODUCT_REQUIRED_TYPES = new Set(['PRODUCT_VIEW_OPEN', 'PRODUCT_VIEW_CLOSE']);

/**
 * Simpan batch event UI dari klien (PRD §9 `POST /api/events`).
 * - Status selain SURVEYING/SHOPPING: diabaikan diam-diam (200).
 * - Tipe server-only (STAGE_*, CART_*, ...) dibuang: hanya server yang boleh mencatatnya.
 * - `productId` wajib untuk event tampilan produk dan harus ada di katalog responden.
 */
export async function acceptClientEvents(respondent, events) {
  if (!ACTIVE_STATUSES.has(respondent.status)) {
    return { ok: true, accepted: 0, ignored: events.length };
  }
  const clientEvents = events.filter((e) => isClientEventType(e.type));
  const ignored = events.length - clientEvents.length;
  if (clientEvents.length === 0) return { ok: true, accepted: 0, ignored };

  if (clientEvents.some((e) => PRODUCT_REQUIRED_TYPES.has(e.type) && !e.productId)) {
    throw apiError('VALIDATION_ERROR', 'productId wajib untuk event tampilan produk.');
  }

  const db = getPool();
  const productIds = [...new Set(clientEvents.map((e) => e.productId).filter(Boolean))];
  if (productIds.length > 0) {
    const inCatalog = await findCatalogProductIds(db, respondent.id, productIds);
    if (productIds.some((id) => !inCatalog.has(id))) {
      throw apiError('PRODUCT_NOT_IN_CATALOG', 'Produk ini tidak ada di katalog Anda.');
    }
  }

  // clientTs disimpan apa adanya (dinormalisasi ke ISO); analisis mengurutkan dengan serverTs lalu id.
  await insertEvents(
    db,
    respondent.id,
    clientEvents.map((e) => ({ ...e, clientTs: new Date(e.clientTs).toISOString() })),
  );
  return { ok: true, accepted: clientEvents.length, ignored };
}
