import os from 'node:os';
import path from 'node:path';

import dotenv from 'dotenv';

import { REPO_ROOT } from '../config/paths.js';
import { resolveTestDatabaseUrl } from './test-env.js';

/**
 * Muat .env lalu arahkan DATABASE_URL ke database tes. Idempoten: URL dev asli
 * disimpan di DEV_DATABASE_URL_ORIGINAL agar pemanggilan kedua (worker) tetap aman.
 */
export function applyTestEnv() {
  dotenv.config({ path: path.join(REPO_ROOT, '.env'), quiet: true });
  if (!process.env.DEV_DATABASE_URL_ORIGINAL) {
    process.env.DEV_DATABASE_URL_ORIGINAL = process.env.DATABASE_URL ?? '';
  }
  const testUrl = resolveTestDatabaseUrl(
    process.env.DEV_DATABASE_URL_ORIGINAL,
    process.env.DATABASE_URL_TEST,
  );
  process.env.DATABASE_URL = testUrl;
  process.env.NODE_ENV = 'test';
  // Tes memakai X-Forwarded-For untuk mensimulasikan IP berbeda (rate limit).
  process.env.TRUST_PROXY = 'true';
  // File upload tes tidak boleh masuk ke folder upload dev.
  process.env.UPLOAD_DIR = path.join(os.tmpdir(), 'survei-v2-test-uploads');
  return testUrl;
}
