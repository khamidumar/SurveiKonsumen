import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { assertResettableDatabase } from '../../../db/lib/guard.js';
import { runMigrations } from '../../../db/lib/migrator.js';
import { q } from '../helpers/db.js';

const SCHEMA = 'mig_test';
let dir;
let url;

beforeAll(async () => {
  await q(`DROP SCHEMA IF EXISTS ${SCHEMA} CASCADE`);
  await q(`CREATE SCHEMA ${SCHEMA}`);
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mig-'));
  const u = new URL(process.env.DATABASE_URL);
  u.searchParams.set('options', `-c search_path=${SCHEMA}`);
  url = u.toString();
});

afterAll(async () => {
  await q(`DROP SCHEMA IF EXISTS ${SCHEMA} CASCADE`);
  await fs.rm(dir, { recursive: true, force: true });
});

async function tableExists(name) {
  const { rows } = await q('SELECT to_regclass($1) AS t', [`${SCHEMA}.${name}`]);
  return rows[0].t !== null;
}

describe('migrate runner', () => {
  it('migrasi gagal di tengah tidak meninggalkan tabel setengah jadi', async () => {
    await fs.writeFile(path.join(dir, '001_ok.sql'), 'CREATE TABLE satu (id int);');
    await fs.writeFile(
      path.join(dir, '002_rusak.sql'),
      'CREATE TABLE dua (id int);\nINI BUKAN SQL;',
    );
    await fs.writeFile(path.join(dir, '003_tidak_jalan.sql'), 'CREATE TABLE tiga (id int);');

    await expect(runMigrations(url, { dir })).rejects.toThrow(/002_rusak\.sql/);
    expect(await tableExists('satu')).toBe(true);
    expect(await tableExists('dua')).toBe(false);
    expect(await tableExists('tiga')).toBe(false);
    const { rows } = await q(`SELECT name FROM ${SCHEMA}.schema_migrations ORDER BY name`);
    expect(rows.map((r) => r.name)).toEqual(['001_ok.sql']);
  });

  it('melanjutkan dari file yang belum tercatat setelah diperbaiki', async () => {
    await fs.writeFile(path.join(dir, '002_rusak.sql'), 'CREATE TABLE dua (id int);');
    const ran = await runMigrations(url, { dir });
    expect(ran).toEqual(['002_rusak.sql', '003_tidak_jalan.sql']);
    expect(await runMigrations(url, { dir })).toEqual([]);
  });
});

describe('guard reset/seed-demo', () => {
  it('hanya mengizinkan survei_v2 dan survei_v2_test', () => {
    expect(assertResettableDatabase('postgresql://u@h/survei_v2_test', 'test')).toBe(
      'survei_v2_test',
    );
    expect(() => assertResettableDatabase('postgresql://u@h/survei', 'test')).toThrow(
      /tidak diizinkan/,
    );
    expect(() => assertResettableDatabase('postgresql://u@h/survei_v2', 'production')).toThrow(
      /production/,
    );
  });
});
