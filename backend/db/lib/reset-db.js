import pg from 'pg';

import { assertResettableDatabase } from './guard.js';
import { runMigrations } from './migrator.js';

/** Dev/test saja: kosongkan skema public lalu jalankan ulang semua migrasi. */
export async function resetDatabase(connectionString, { log = () => {} } = {}) {
  assertResettableDatabase(connectionString);
  const client = new pg.Client({ connectionString, application_name: 'survei-reset' });
  await client.connect();
  try {
    await client.query('DROP SCHEMA public CASCADE');
    await client.query('CREATE SCHEMA public');
  } finally {
    await client.end();
  }
  return runMigrations(connectionString, { log });
}
