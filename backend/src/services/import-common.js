import { ApiError, apiError } from '../lib/api-error.js';
import { getImportToken } from '../lib/excel/import-token.js';
import { missingHeaders, parseImportFile } from '../lib/excel/parse.js';
import { getLogger } from '../middleware/logger.js';

export const IMPORT_MAX_BYTES = 5 * 1024 * 1024;

/** Baca file impor dan pastikan kolom wajib ada (400 PARSE_ERROR / INVALID_HEADERS). */
export async function parseWithHeaders(file, { maxRows, requiredHeaders, headerMessage }) {
  const parsed = await parseImportFile(file.buffer, file.originalname, {
    maxBytes: IMPORT_MAX_BYTES,
    maxRows,
  });
  if (!parsed.ok) throw apiError('PARSE_ERROR', parsed.message);
  const missing = missingHeaders(parsed.headers, requiredHeaders);
  if (missing.length > 0) throw apiError('INVALID_HEADERS', headerMessage(missing.join(', ')));
  return parsed;
}

export function requireImportToken(token, kind, adminId, message) {
  const entry = getImportToken(token, kind, adminId);
  if (!entry) throw apiError('INVALID_TOKEN', message);
  return entry;
}

/** Aturan commit bersama impor produk & soal. */
export function assertCommittable(rows, errorCount, mode) {
  if (rows.length === 0) throw apiError('NO_VALID_ROWS', 'Tidak ada baris valid untuk disimpan.');
  if (mode === 'all' && errorCount > 0) {
    throw apiError(
      'HAS_ERRORS',
      'Masih ada baris error. Gunakan mode simpan baris valid saja atau perbaiki file.',
    );
  }
}

/**
 * Error transaksi impor → 500 TRANSACTION_FAILED dengan pesan umum.
 * Pesan error DB hanya masuk log (aplikasi lama mengirimkannya ke klien).
 */
export function transactionFailed(error, context, message) {
  if (error instanceof ApiError) return error;
  getLogger().error(
    { context, code: error?.code, err: error?.message },
    '[import] Transaksi gagal',
  );
  return apiError('TRANSACTION_FAILED', message);
}
