import { getLogger } from '../middleware/logger.js';
import { insertEvent } from '../repositories/behavior-event.repo.js';

const SAVEPOINT = 'behavior_event_sp';

/**
 * Catat event perilaku di dalam transaksi tanpa pernah menggagalkan aksi utama:
 * insert dibungkus SAVEPOINT sehingga kegagalan tidak merusak transaksi luar.
 * Log tanpa PII (hanya id responden, tipe event, kode error).
 */
export async function recordBehaviorEvent(client, respondentId, event) {
  try {
    await client.query(`SAVEPOINT ${SAVEPOINT}`);
    await insertEvent(client, respondentId, event);
    await client.query(`RELEASE SAVEPOINT ${SAVEPOINT}`);
    return true;
  } catch (error) {
    try {
      await client.query(`ROLLBACK TO SAVEPOINT ${SAVEPOINT}`);
    } catch {
      // Transaksi mungkin sudah tidak bisa dipulihkan; aksi utama tetap dilanjutkan.
    }
    getLogger().error(
      { respondentId, type: event.type, code: error?.code ?? 'UNKNOWN' },
      '[behavior-log] gagal mencatat event',
    );
    return false;
  }
}
