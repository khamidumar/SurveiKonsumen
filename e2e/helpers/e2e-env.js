import path from 'node:path';
import { fileURLToPath } from 'node:url';

import dotenv from 'dotenv';

import { dbNameFromUrl, resolveTestDatabaseUrl } from '../../backend/src/tests/test-env.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export const E2E_PORT = Number(process.env.E2E_PORT ?? 3100);
export const E2E_BASE_URL = `http://localhost:${E2E_PORT}`;

/**
 * Muat .env lalu paksa DATABASE_URL ke database tes. Idempoten: URL dev asli disimpan di
 * E2E_DEV_DATABASE_URL agar pemanggilan ulang (worker Playwright) tetap aman.
 */
export function applyE2eEnv() {
  dotenv.config({ path: path.join(REPO_ROOT, '.env'), quiet: true });
  if (!process.env.E2E_DEV_DATABASE_URL) {
    process.env.E2E_DEV_DATABASE_URL = process.env.DATABASE_URL ?? '';
  }
  const testUrl = resolveTestDatabaseUrl(
    process.env.E2E_DEV_DATABASE_URL,
    process.env.DATABASE_URL_TEST,
  );
  process.env.DATABASE_URL = testUrl;
  return testUrl;
}

/** Dipanggil sebelum tes menyentuh DB: tolak bila DATABASE_URL bukan database tes. */
export function assertSafeTestDatabase() {
  const active = process.env.DATABASE_URL ?? '';
  const test = process.env.DATABASE_URL_TEST ?? '';
  if (!test || active !== test) {
    throw new Error('[e2e-env] DATABASE_URL harus menunjuk ke DATABASE_URL_TEST.');
  }
  if (dbNameFromUrl(active) === dbNameFromUrl(process.env.E2E_DEV_DATABASE_URL ?? '')) {
    throw new Error('[e2e-env] Database tes sama dengan database dev.');
  }
}
