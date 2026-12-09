/**
 * Uji beban lokal (R11, PRD §13.2): banyak responden dari SATU IP (skenario jaringan kantor/NAT).
 *
 *   pnpm loadtest [--users 500] [--register-window 10] [--rate 300] [--duration 30]
 *                 [--register-per-ip 500]
 *
 * Model (docs/DECISIONS.md, Langkah 6): tiap responden = "pengguna virtual" dengan koneksi
 * keep-alive dan jeda berpikir acak (eksponensial), sehingga permintaan tidak datang serempak.
 * Orang butuh >= 3 dtk per soal, jadi 500 responden aktif ≈ 170 autosave/dtk; bawaan 300
 * permintaan/dtk (≈ 1,8× model) dengan 1 baca soal : 5 autosave.
 *
 * Tiap responden datang pada waktu acak dalam `--register-window` detik (0 = semua serentak,
 * uji ledakan), mendaftar sebagai perangkat baru, langsung membuka survei, lalu menjawab sampai
 * `--duration` detik setelah jendela registrasi berakhir.
 * Lulus bila tiap fase: p95 < 500 ms, 0 respons 5xx, 0 galat jaringan, semua registrasi 201.
 *
 * Hanya memakai database TES (DATABASE_URL_TEST); server dijalankan sendiri oleh skrip ini dan
 * responden uji dihapus di akhir. Tidak ada data yang keluar dari mesin ini.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import pg from 'pg';

import { applyE2eEnv, assertSafeTestDatabase } from '../e2e/helpers/e2e-env.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOADTEST_NAME = 'Uji Beban Lokal';
const P95_LIMIT_MS = 500;
const PUTS_PER_READ = 5;

const { values: args } = parseArgs({
  options: {
    users: { type: 'string', default: '500' },
    'register-window': { type: 'string', default: '10' },
    rate: { type: 'string', default: '300' },
    duration: { type: 'string', default: '30' },
    'register-per-ip': { type: 'string' },
    port: { type: 'string', default: '3199' },
  },
});
const USERS = Number(args.users);
const REGISTER_WINDOW_MS = Number(args['register-window']) * 1000;
const RATE = Number(args.rate);
const DURATION_MS = Number(args.duration) * 1000;
const REGISTER_PER_IP = Number(args['register-per-ip'] ?? USERS);
const BASE = `http://localhost:${args.port}`;

const dbUrl = applyE2eEnv();
assertSafeTestDatabase();

async function withDb(fn) {
  const client = new pg.Client({ connectionString: dbUrl });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

const cleanup = () =>
  withDb((db) => db.query('DELETE FROM respondents WHERE nama = $1', [LOADTEST_NAME]));

const sleep = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
/** Jeda berpikir eksponensial (kedatangan Poisson): rata-rata `meanMs`, tidak serempak. */
const thinkTime = (meanMs) => -Math.log(1 - Math.random()) * meanMs;

function startServer() {
  return spawn(process.execPath, ['backend/src/server.js'], {
    cwd: ROOT,
    stdio: ['ignore', 'ignore', 'inherit'],
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: args.port,
      APP_URL: BASE,
      DATABASE_URL: dbUrl,
      LOG_LEVEL: 'warn',
      TRUST_PROXY: 'false',
      RATE_LIMIT_REGISTER_PER_IP: String(REGISTER_PER_IP),
    },
  });
}

async function waitForHealth(timeoutMs = 30_000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) return;
    } catch {
      // server belum siap
    }
    await sleep(300);
  }
  throw new Error('Server tidak siap dalam 30 detik.');
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  return Math.round(sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]);
}

/** Pencatat satu fase: latensi per permintaan, hitungan status, galat jaringan. */
function recorder() {
  const latencies = [];
  const statuses = {};
  let networkErrors = 0;
  return {
    async time(send) {
      const start = performance.now();
      try {
        const res = await send();
        await res.arrayBuffer();
        latencies.push(performance.now() - start);
        statuses[res.status] = (statuses[res.status] ?? 0) + 1;
        return res;
      } catch {
        networkErrors += 1;
        return null;
      }
    },
    summary() {
      const sorted = [...latencies].sort((a, b) => a - b);
      const fivexx = Object.entries(statuses)
        .filter(([code]) => code.startsWith('5'))
        .reduce((n, [, count]) => n + count, 0);
      return {
        total: latencies.length,
        p50: percentile(sorted, 0.5),
        p95: percentile(sorted, 0.95),
        p99: percentile(sorted, 0.99),
        max: Math.round(sorted.at(-1) ?? 0),
        statuses,
        fivexx,
        networkErrors,
      };
    },
  };
}

const REGISTRATION_BODY = JSON.stringify({
  nama: LOADTEST_NAME,
  tanggalLahir: '1998-04-12',
  pendapatan: '3_5JT',
  gender: 'PEREMPUAN',
  paylater: 'SESEKALI',
});

/** Registrasi sebagai perangkat baru (tanpa cookie); hasil = cookie sesi `rid` atau null. */
async function register(rec) {
  const res = await rec.time(() =>
    fetch(`${BASE}/api/respondents`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: BASE },
      body: REGISTRATION_BODY,
    }),
  );
  if (res?.status !== 201) return null;
  const rid = res.headers.getSetCookie().find((c) => c.startsWith('rid='));
  return rid ? rid.split(';')[0] : null;
}

/** Satu langkah responden: tiap `PUTS_PER_READ + 1` langkah sekali baca soal, sisanya autosave. */
function surveyStep(recs, cookie, step, questionIds) {
  if (step % (PUTS_PER_READ + 1) === 0) {
    return recs.read.time(() => fetch(`${BASE}/api/survey/questions`, { headers: { cookie } }));
  }
  const id = questionIds[Math.floor(Math.random() * questionIds.length)];
  return recs.write.time(() =>
    fetch(`${BASE}/api/survey/answers/${id}`, {
      method: 'PUT',
      headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify({ value: 1 + Math.floor(Math.random() * 6) }),
    }),
  );
}

/**
 * Satu responden: datang pada waktu acak dalam jendela registrasi, mendaftar, langsung membuka
 * survei (kunjungan pertama membekukan urutan soal), lalu menjawab dengan jeda berpikir acak.
 */
async function journey(recs, questionIds, until) {
  await sleep(Math.random() * REGISTER_WINDOW_MS);
  const cookie = await register(recs.register);
  if (!cookie) return false;
  const meanThinkMs = (USERS / RATE) * 1000;
  for (let step = 0; Date.now() < until; step += 1) {
    await surveyStep(recs, cookie, step, questionIds);
    await sleep(thinkTime(meanThinkMs));
  }
  return true;
}

async function runAll() {
  const questionIds = await withDb(async (db) => {
    const { rows } = await db.query(
      `SELECT id FROM questions WHERE is_current AND is_active AND deleted_at IS NULL
         AND type = 'LIKERT'`,
    );
    return rows.map((row) => row.id);
  });
  const recs = { register: recorder(), read: recorder(), write: recorder() };
  const until = Date.now() + REGISTER_WINDOW_MS + DURATION_MS;
  const joined = await Promise.all(
    Array.from({ length: USERS }, () => journey(recs, questionIds, until)),
  );
  const seconds = (REGISTER_WINDOW_MS + DURATION_MS) / 1000;
  return {
    registered: joined.filter(Boolean).length,
    register: recs.register.summary(),
    read: { ...recs.read.summary(), seconds },
    write: { ...recs.write.summary(), seconds },
  };
}

function report(name, s) {
  const codes = Object.entries(s.statuses)
    .map(([code, count]) => `${code}×${count}`)
    .join(', ');
  const rate = s.seconds ? `, ${Math.round(s.total / s.seconds)}/dtk` : '';
  console.log(
    `\n[${name}] ${s.total} permintaan${rate}\n` +
      `  latensi ms: p50 ${s.p50}, p95 ${s.p95}, p99 ${s.p99}, maks ${s.max}\n` +
      `  status: ${codes || '-'} | galat jaringan ${s.networkErrors}`,
  );
}

async function runPhases(checks) {
  await waitForHealth();
  const r = await runAll();
  report('registrasi', r.register);
  report('survei: baca soal (GET)', r.read);
  report('survei: autosave (PUT)', r.write);
  checks.push(
    ['registrasi', r.register, r.registered === USERS],
    ['survei baca soal', r.read, true],
    ['survei autosave', r.write, true],
  );
}

async function main() {
  console.log(
    `[loadtest] ${USERS} responden dari 1 IP; registrasi dalam ${REGISTER_WINDOW_MS / 1000} dtk; ` +
      `survei ±${RATE} permintaan/dtk selama ${DURATION_MS / 1000} dtk; ` +
      `RATE_LIMIT_REGISTER_PER_IP=${REGISTER_PER_IP}`,
  );
  await cleanup();
  await withDb((db) => db.query('UPDATE settings SET survey_open = true WHERE id = 1'));
  const server = startServer();
  const checks = [];
  try {
    await runPhases(checks);
  } finally {
    server.kill();
    await cleanup();
  }

  let ok = true;
  console.log('\n[loadtest] hasil:');
  for (const [name, s, complete] of checks) {
    const pass = s.p95 < P95_LIMIT_MS && s.fivexx === 0 && s.networkErrors === 0 && complete;
    ok &&= pass;
    console.log(
      `  ${pass ? 'LULUS' : 'GAGAL'} ${name}: p95 ${s.p95} ms (< ${P95_LIMIT_MS}), ` +
        `5xx ${s.fivexx}, galat ${s.networkErrors}${complete ? '' : ', registrasi tidak lengkap'}`,
    );
  }
  process.exitCode = ok ? 0 : 1;
}

main().catch((error) => {
  console.error(`[loadtest] gagal: ${error.message}`);
  process.exitCode = 1;
});
