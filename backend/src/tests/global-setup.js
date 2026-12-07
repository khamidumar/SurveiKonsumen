import { applyTestEnv } from './load-test-env.js';

/** Sekali sebelum seluruh suite: reset skema database tes lalu jalankan semua migrasi. */
export default async function globalSetup() {
  applyTestEnv();
  const { resetDatabase } = await import('../../db/lib/reset-db.js');
  await resetDatabase(process.env.DATABASE_URL);
}
