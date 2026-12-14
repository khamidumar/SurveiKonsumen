import http from 'node:http';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import WebSocket from 'ws';

import { attachAdminSocket } from '../../realtime/admin-socket.js';
import { ensureAdmin, ORIGIN, resetLimits, testApp } from '../helpers/app.js';
import { clearRespondents, q } from '../helpers/db.js';

const EMAIL = 'admin-socket-test@survei.test';
let server;
let socket;
let admin;
let url;

function connect({ cookie = admin.cookie, origin = ORIGIN(), path = '/api/admin/ws' } = {}) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  if (origin) headers.Origin = origin;
  return new WebSocket(`${url}${path}`, { headers });
}

const opened = (ws) =>
  new Promise((resolve, reject) => {
    ws.once('open', resolve);
    ws.once('error', reject);
  });

/** Status HTTP penolakan upgrade. */
const rejected = (ws) =>
  new Promise((resolve, reject) => {
    ws.once('unexpected-response', (req, res) => {
      resolve(res.statusCode);
      req.destroy();
    });
    ws.once('open', () => reject(new Error('koneksi seharusnya ditolak')));
    ws.once('error', () => {});
  });

const nextMessage = (ws) =>
  new Promise((resolve) => ws.once('message', (data) => resolve(data.toString())));
const closed = (ws) => new Promise((resolve) => ws.once('close', (code) => resolve(code)));

beforeAll(async () => {
  admin = await ensureAdmin(EMAIL);
  server = http.createServer(testApp());
  socket = attachAdminSocket(server, { heartbeatMs: 100 });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  url = `ws://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  resetLimits();
  await clearRespondents();
});

afterAll(async () => {
  socket.close();
  await new Promise((resolve) => server.close(resolve));
  await clearRespondents();
  await q('DELETE FROM admin_users WHERE email = $1', [EMAIL]);
});

describe('WebSocket admin: akses', () => {
  it('menolak tanpa sesi admin (401)', async () => {
    expect(await rejected(connect({ cookie: null }))).toBe(401);
  });

  it('menolak Origin asing walau sesi valid (403)', async () => {
    expect(await rejected(connect({ origin: 'https://evil.example.com' }))).toBe(403);
  });

  it('menolak jalur lain', async () => {
    expect(await rejected(connect({ path: '/api/ws-lain' }))).toBe(404);
  });
});

describe('WebSocket admin: sinyal perubahan', () => {
  it('registrasi responden mengirim sinyal tanpa data pribadi', async () => {
    const ws = connect();
    await opened(ws);
    const message = nextMessage(ws);
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/respondents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: ORIGIN() },
      body: JSON.stringify({
        nama: 'Sinyal Rahasia',
        tanggalLahir: '1996-06-06',
        gender: 'PEREMPUAN',
        pendapatan: '3_5JT',
        paylater: 'SESEKALI',
      }),
    });
    expect(res.status).toBe(201);
    const raw = await message;
    expect(JSON.parse(raw)).toEqual({ type: 'changed', topics: ['respondents'] });
    expect(raw).not.toContain('Sinyal');
    ws.close();
  });

  it('sesi yang dicabut memutus koneksi dengan kode 4401', async () => {
    const ws = connect();
    await opened(ws);
    const code = closed(ws);
    await q('UPDATE admin_users SET session_version = session_version + 1 WHERE email = $1', [
      EMAIL,
    ]);
    expect(await code).toBe(4401);
  });
});
