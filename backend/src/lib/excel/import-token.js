import { randomBytes } from 'node:crypto';

/**
 * Penyimpanan hasil pratinjau impor di memori proses (TTL 15 menit), terikat ke admin
 * dan jenis impor. Commit hanya memakai data yang sudah divalidasi saat pratinjau.
 */
const STORE = new Map();
export const IMPORT_TOKEN_TTL_MS = 15 * 60 * 1000;

function sweep(now = Date.now()) {
  for (const [key, entry] of STORE) if (entry.expiresAt <= now) STORE.delete(key);
}

export function createImportToken(kind, adminId, data) {
  sweep();
  const now = Date.now();
  const payload = {
    token: randomBytes(24).toString('hex'),
    kind,
    adminId,
    createdAt: now,
    expiresAt: now + IMPORT_TOKEN_TTL_MS,
    data,
  };
  STORE.set(payload.token, payload);
  return payload;
}

export function getImportToken(token, kind, adminId) {
  sweep();
  const entry = typeof token === 'string' ? STORE.get(token) : undefined;
  if (!entry || entry.kind !== kind || entry.adminId !== adminId) return null;
  return entry;
}

export function consumeImportToken(token) {
  STORE.delete(token);
}

export function resetImportTokenStoreForTest() {
  STORE.clear();
}
