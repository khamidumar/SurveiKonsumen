import http from 'node:http';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { createApp } from '../../app.js';
import { createAdminStream } from '../../realtime/admin-stream.js';
import { readAdminSession } from '../../services/admin-auth.service.js';
import { ensureAdmin, ORIGIN, resetLimits } from '../helpers/app.js';
import { clearRespondents, q } from '../helpers/db.js';

const EMAIL = 'admin-stream-test@survei.test';
let server;
let stream;
let admin;
let url;
let databaseDown = false;
const opened = [];

async function connect({ cookie = admin.cookie } = {}) {
  const controller = new AbortController();
  opened.push(controller);
  return fetch(`${url}/api/admin/stream`, {
    headers: cookie ? { Cookie: cookie } : {},
    signal: controller.signal,
  });
}

/** Baca aliran sampai teksnya memuat `needle`; `done` bila server menutup aliran. */
function reader(response) {
  const source = response.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  return {
    async until(needle) {
      while (!text.includes(needle)) {
        const { value, done } = await source.read();
        if (done) throw new Error(`aliran ditutup sebelum ada: ${needle}`);
        text += decoder.decode(value, { stream: true });
      }
      return text;
    },
    async end() {
      for (;;) {
        const { value, done } = await source.read();
        if (done) return text;
        text += decoder.decode(value, { stream: true });
      }
    },
  };
}

beforeAll(async () => {
  admin = await ensureAdmin(EMAIL);
  stream = createAdminStream({
    heartbeatMs: 100,
    getSession: async (token) => {
      if (databaseDown) throw new Error('database putus');
      return readAdminSession(token);
    },
  });
  server = http.createServer(createApp({ adminStream: stream }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  resetLimits();
  await clearRespondents();
});

afterAll(async () => {
  stream.close();
  for (const controller of opened) controller.abort();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await clearRespondents();
  await q('DELETE FROM admin_users WHERE email = $1', [EMAIL]);
});

describe('aliran SSE admin', () => {
  it('menolak tanpa sesi admin (401)', async () => {
    expect((await connect({ cookie: null })).status).toBe(401);
  });

  it('dibuka sebagai event-stream yang tidak di-cache dan tidak ditahan proxy', async () => {
    const res = await connect();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/event-stream');
    expect(res.headers.get('cache-control')).toBe('no-cache, no-transform');
    expect(res.headers.get('x-accel-buffering')).toBe('no');
    await reader(res).until(': ping');
  });

  it('registrasi responden mengirim sinyal tanpa data pribadi', async () => {
    const events = reader(await connect());
    const res = await fetch(`${url}/api/respondents`, {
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
    const text = await events.until('data: ');
    const line = text.split('\n').find((part) => part.startsWith('data: '));
    expect(JSON.parse(line.slice(6))).toEqual({ type: 'changed', topics: ['respondents'] });
    expect(text).not.toContain('Sinyal');
  }, 20_000);

  it('gangguan database sesaat tidak memutus aliran', async () => {
    const events = reader(await connect());
    databaseDown = true;
    await events.until(': ping\n\n: ping');
    databaseDown = false;
  });

  it('sesi yang dicabut mengirim event unauthorized lalu menutup aliran', async () => {
    const events = reader(await connect());
    await q('UPDATE admin_users SET session_version = session_version + 1 WHERE email = $1', [
      EMAIL,
    ]);
    expect(await events.end()).toContain('event: unauthorized\ndata: {}');
  });
});
