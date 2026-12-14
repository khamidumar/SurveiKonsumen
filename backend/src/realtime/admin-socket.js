import { STATUS_CODES } from 'node:http';

import cookieParser from 'cookie-parser';
import { WebSocket, WebSocketServer } from 'ws';

import { REALTIME_PATH, REALTIME_UNAUTHORIZED_CODE } from '@survei/shared/validators/realtime.js';

import { ADMIN_SESSION_COOKIE } from '../lib/auth.js';
import { realtimeBus } from '../lib/realtime-bus.js';
import { isAllowedOriginValue } from '../middleware/origin-check.js';
import { getAdminSession } from '../services/admin-auth.service.js';

const parseCookies = cookieParser();

function readSessionToken(req) {
  parseCookies(req, {}, () => {});
  return req.cookies?.[ADMIN_SESSION_COOKIE];
}

function reject(socket, status) {
  socket.end(`HTTP/1.1 ${status} ${STATUS_CODES[status]}\r\nConnection: close\r\n\r\n`);
}

/** Status penolakan upgrade, atau token sesi bila boleh tersambung. */
async function authorize(req) {
  if (new URL(req.url, 'http://localhost').pathname !== REALTIME_PATH) return { status: 404 };
  if (!isAllowedOriginValue(req.headers.origin)) return { status: 403 };
  const token = readSessionToken(req);
  if (!(await getAdminSession(token))) return { status: 401 };
  return { token };
}

/**
 * WebSocket admin: server → klien saja, berisi nama kelompok data yang berubah (tanpa PII).
 * Sesi dicek saat upgrade dan diulang tiap detak jantung.
 */
export function attachAdminSocket(server, { heartbeatMs = 30_000, bus = realtimeBus } = {}) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });

  function accept(ws, token) {
    ws.sessionToken = token;
    ws.isAlive = true;
    ws.on('pong', () => (ws.isAlive = true));
    ws.on('error', () => ws.terminate());
  }

  async function onUpgrade(req, socket, head) {
    socket.on('error', () => socket.destroy());
    const { status, token } = await authorize(req).catch(() => ({ status: 500 }));
    if (status) return reject(socket, status);
    return wss.handleUpgrade(req, socket, head, (ws) => accept(ws, token));
  }

  async function check(ws) {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
    // Gangguan database sesaat tidak memutus admin; sesi dicek lagi pada detak berikutnya.
    const session = await getAdminSession(ws.sessionToken).catch(() => undefined);
    if (session === null) ws.close(REALTIME_UNAUTHORIZED_CODE, 'Sesi berakhir');
    return undefined;
  }

  const heartbeat = setInterval(() => wss.clients.forEach(check), heartbeatMs);
  heartbeat.unref();
  const unsubscribe = bus.subscribe((topics) => {
    const message = JSON.stringify({ type: 'changed', topics });
    for (const ws of wss.clients) if (ws.readyState === WebSocket.OPEN) ws.send(message);
  });
  server.on('upgrade', onUpgrade);

  return {
    /** Wajib sebelum `server.close()`: koneksi yang sudah di-upgrade tidak ditutup otomatis. */
    close() {
      clearInterval(heartbeat);
      unsubscribe();
      server.off('upgrade', onUpgrade);
      for (const ws of wss.clients) ws.terminate();
      wss.close();
    },
  };
}
