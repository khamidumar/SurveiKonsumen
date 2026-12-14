/**
 * Dev server + tunnel ngrok: buka aplikasi ke internet lewat satu URL https (coba dari HP/kantor lain).
 *
 *   pnpm dev:ngrok
 *
 * Alur: jalankan `ngrok http 5173` → baca URL publik dari API lokal ngrok (127.0.0.1:4040) →
 * jalankan `pnpm dev` dengan APP_EXTRA_ORIGINS=<URL ngrok> (agar cek Origin/CSRF lolos) dan
 * TRUST_PROXY=true. Vite meneruskan /api ke Express, jadi hanya port 5173 yang dibuka.
 *
 * Opsional di backend/.env:NGROK_DOMAIN="nama-anda.ngrok-free.dev" (domain statis gratis) supaya URL tetap.
 * Prasyarat sekali saja: `ngrok config add-authtoken <token>` (dari dashboard.ngrok.com).
 */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

import dotenv from 'dotenv';

import { ENV_FILE } from '../backend/src/config/paths.js';

dotenv.config({ path: ENV_FILE, quiet: true });

const VITE_PORT = 5173;
const INSPECT_URL = 'http://127.0.0.1:4040/api/tunnels';
const isWin = process.platform === 'win32';
const children = [];

function stopAll() {
  for (const child of children) {
    // Di Windows, kill() biasa tidak mematikan proses anak dari shell; taskkill /T mematikan seluruh pohonnya.
    if (isWin && child.pid) spawn('taskkill', ['/PID', String(child.pid), '/T', '/F']);
    else child.kill();
  }
}
process.on('SIGINT', () => {
  stopAll();
  process.exit(0);
});
process.on('SIGTERM', stopAll);

async function readPublicUrl() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(INSPECT_URL);
      const { tunnels } = await res.json();
      const https = tunnels.find((t) => t.public_url.startsWith('https://'));
      if (https) return https.public_url;
    } catch {
      // ngrok belum siap
    }
    await sleep(500);
  }
  return null;
}

const ngrokArgs = ['http', String(VITE_PORT)];
if (process.env.NGROK_DOMAIN) ngrokArgs.push(`--url=${process.env.NGROK_DOMAIN}`);

const ngrok = spawn('ngrok', ngrokArgs, { stdio: ['ignore', 'ignore', 'inherit'] });
children.push(ngrok);
ngrok.on('exit', (code) => {
  console.error(`ngrok berhenti (kode ${code}). Pastikan authtoken sudah dipasang.`);
  stopAll();
  process.exit(code ?? 1);
});

const publicUrl = await readPublicUrl();
if (!publicUrl) {
  console.error('Gagal membaca URL ngrok dari http://127.0.0.1:4040.');
  stopAll();
  process.exit(1);
}

const origins = [process.env.APP_EXTRA_ORIGINS, publicUrl].filter(Boolean).join(',');
console.log(`\n  URL publik: ${publicUrl}\n  Admin:      ${publicUrl}/admin\n`);

const dev = spawn('pnpm', ['dev'], {
  stdio: 'inherit',
  shell: isWin,
  env: { ...process.env, APP_EXTRA_ORIGINS: origins, TRUST_PROXY: 'true' },
});
children.push(dev);
dev.on('exit', (code) => {
  stopAll();
  process.exit(code ?? 0);
});
