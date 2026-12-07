import pg from 'pg';

import { assertSafeTestDatabase } from './e2e-env.js';

/** Jalankan fn dengan klien pg ke database tes, lalu tutup. */
export async function withTestDb(fn) {
  assertSafeTestDatabase();
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}
