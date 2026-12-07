import { getPool } from './pool.js';

/** SQLSTATE yang aman diulang: deadlock_detected, serialization_failure. */
export const RETRYABLE_SQLSTATES = new Set(['40P01', '40001']);
export const MAX_TRANSACTION_ATTEMPTS = 3;

/**
 * Jalankan `fn(client)` di dalam satu transaksi.
 * COMMIT bila sukses, ROLLBACK bila melempar, koneksi selalu dilepas.
 * Deadlock/serialization failure diulang maksimal 3 kali.
 */
export async function withTransaction(
  fn,
  { pool = getPool(), attempts = MAX_TRANSACTION_ATTEMPTS } = {},
) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      lastError = error;
      try {
        await client.query('ROLLBACK');
      } catch {
        // koneksi rusak; tetap dilepas di finally
      }
      if (!RETRYABLE_SQLSTATES.has(error?.code) || attempt === attempts) throw error;
    } finally {
      client.release();
    }
  }
  throw lastError;
}
