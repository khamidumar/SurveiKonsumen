import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import pg from 'pg';

export const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../migrations',
);

const MIGRATION_FILE = /^\d{3}_[a-z0-9_]+\.sql$/;

/** Daftar file migrasi bernomor, terurut. */
export async function listMigrationFiles(dir = MIGRATIONS_DIR) {
  const names = await fs.readdir(dir);
  return names.filter((n) => MIGRATION_FILE.test(n)).sort();
}

/**
 * Jalankan migrasi yang belum tercatat di `schema_migrations`.
 * Tiap file dalam transaksinya sendiri; berhenti di error pertama (file itu batal seluruhnya).
 * @returns {Promise<string[]>} nama file yang baru dijalankan
 */
export async function runMigrations(
  connectionString,
  { dir = MIGRATIONS_DIR, log = () => {} } = {},
) {
  const client = new pg.Client({ connectionString, application_name: 'survei-migrate' });
  await client.connect();
  try {
    await client.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         name TEXT PRIMARY KEY,
         applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
       )`,
    );
    const { rows } = await client.query('SELECT name FROM schema_migrations');
    const applied = new Set(rows.map((r) => r.name));
    const files = await listMigrationFiles(dir);
    const ran = [];
    for (const name of files) {
      if (applied.has(name)) continue;
      const sql = await fs.readFile(path.join(dir, name), 'utf8');
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Migrasi ${name} gagal: ${error.message}`, { cause: error });
      }
      log(`[migrate] ${name}`);
      ran.push(name);
    }
    return ran;
  } finally {
    await client.end();
  }
}
