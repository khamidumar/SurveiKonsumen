import { REALTIME_UNAUTHORIZED_EVENT } from '@survei/shared/validators/realtime.js';

import { ADMIN_SESSION_COOKIE } from '../lib/auth.js';
import { realtimeBus } from '../lib/realtime-bus.js';
import { readAdminSession } from '../services/admin-auth.service.js';

const HEADERS = {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache, no-transform',
  // Nginx menahan respons secara bawaan; sinyal harus langsung diteruskan.
  'X-Accel-Buffering': 'no',
};

/**
 * Aliran SSE admin: server → klien saja, berisi nama kelompok data yang berubah (tanpa PII).
 * Sesi dicek `requireAdmin` saat dibuka dan diulang tiap detak jantung. Detak juga menjaga
 * koneksi diam tidak diputus proxy.
 */
export function createAdminStream({
  heartbeatMs = 25_000,
  bus = realtimeBus,
  getSession = readAdminSession,
} = {}) {
  /** respons terbuka → token sesi */
  const clients = new Map();

  function write(res, chunk) {
    if (!res.writableEnded) res.write(chunk);
  }

  function handler(req, res) {
    res.writeHead(200, HEADERS);
    res.write(': tersambung\n\n');
    clients.set(res, req.cookies[ADMIN_SESSION_COOKIE]);
    res.on('close', () => clients.delete(res));
  }

  async function check([res, token]) {
    // Gangguan database sesaat tidak memutus admin; sesi dicek lagi pada detak berikutnya.
    const session = await getSession(token).catch(() => undefined);
    if (session !== null) return write(res, ': ping\n\n');
    write(res, `event: ${REALTIME_UNAUTHORIZED_EVENT}\ndata: {}\n\n`);
    return res.end();
  }

  const heartbeat = setInterval(() => [...clients].forEach(check), heartbeatMs);
  heartbeat.unref();
  const unsubscribe = bus.subscribe((topics) => {
    const message = `data: ${JSON.stringify({ type: 'changed', topics })}\n\n`;
    for (const res of clients.keys()) write(res, message);
  });

  return {
    handler,
    /** Wajib sebelum `server.close()`: aliran yang terbuka menahan server tetap hidup. */
    close() {
      clearInterval(heartbeat);
      unsubscribe();
      for (const res of clients.keys()) res.end();
      clients.clear();
    },
  };
}
