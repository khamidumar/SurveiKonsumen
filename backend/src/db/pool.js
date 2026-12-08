import pg from 'pg';

import { getEnv } from '../config/env.js';

const { Pool, types } = pg;

// DATE -> 'YYYY-MM-DD' apa adanya (tanggalLahir tidak bergeser zona).
types.setTypeParser(1082, (v) => v);
// NUMERIC -> number (hanya rating; uang memakai INTEGER).
types.setTypeParser(1700, (v) => Number(v));
// INT8/BIGINT (oid 20) dibiarkan string: id audit/event aman di JSON. COUNT(*) di-cast ::int.

let pool = null;

/** Pool PostgreSQL bersama (dibuat saat pertama dipakai). */
export function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: getEnv().DATABASE_URL,
      max: getEnv().PG_POOL_MAX,
      // Gagal cepat (503 lewat error handler) daripada menggantung bila pool habis.
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 30_000,
      application_name: 'survei-backend',
      options: '-c TimeZone=UTC',
    });
    pool.on('error', () => {
      // Koneksi idle yang putus; pool membuat koneksi baru saat dibutuhkan.
    });
  }
  return pool;
}

export async function closePool() {
  if (pool) {
    const p = pool;
    pool = null;
    await p.end();
  }
}
