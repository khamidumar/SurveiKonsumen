import pg from 'pg';

import { resetDatabase } from '../backend/db/lib/reset-db.js';
import { runSeed } from '../backend/db/lib/seed.js';
import { applyE2eEnv, assertSafeTestDatabase } from './helpers/e2e-env.js';

/** Reset database tes (hanya survei_v2_test) lalu isi data awal. */
export default async function globalSetup() {
  const url = applyE2eEnv();
  assertSafeTestDatabase();
  await resetDatabase(url);
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await runSeed(client);
  } finally {
    await client.end();
  }
}
