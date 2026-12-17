import fs from 'node:fs';
import path from 'node:path';

import cookieParser from 'cookie-parser';
import express from 'express';

import { getEnv } from './config/env.js';
import { FRONTEND_DIST } from './config/paths.js';
import { apiNotFound, errorHandler } from './middleware/error-handler.js';
import { jsonBody } from './middleware/json-body.js';
import { httpLogger } from './middleware/logger.js';
import { requestId } from './middleware/request-id.js';
import { securityHeaders } from './middleware/security-headers.js';
import { createAdminStream } from './realtime/admin-stream.js';
import { createApiRouter } from './routes/index.js';

/** Bangun aplikasi Express (dipakai server.js dan Supertest). */
export function createApp({ adminStream = createAdminStream() } = {}) {
  const env = getEnv();
  const app = express();
  app.disable('x-powered-by');
  // X-Forwarded-For hanya dipercaya bila memang di belakang reverse proxy.
  if (env.TRUST_PROXY) app.set('trust proxy', 1);

  app.use(requestId);
  app.use(httpLogger());
  app.use(securityHeaders());
  app.use(cookieParser());

  app.use('/api', jsonBody, createApiRouter({ adminStream }));
  app.use('/api', apiNotFound);

  mountUploads(app, env.UPLOAD_DIR);
  mountFrontend(app);
  app.use(errorHandler);
  return app;
}

/** /uploads hanya menyajikan nama file gambar acak dari server (bukan file lain di folder itu). */
function mountUploads(app, dir) {
  const SAFE = /^\/[a-f0-9]{8,64}\.(jpg|png|webp)$/;
  app.use(
    '/uploads',
    (req, res, next) => (SAFE.test(req.path) ? next() : res.status(404).end()),
    preferWebpVariant(dir),
    // Nama file acak dan tidak pernah ditimpa (ganti foto = nama baru), jadi aman di-cache permanen:
    // satu jaringan kantor tidak mengunduh ulang gambar katalog untuk setiap responden.
    express.static(dir, {
      index: false,
      dotfiles: 'deny',
      fallthrough: false,
      maxAge: '365d',
      immutable: true,
    }),
  );
}

/**
 * File jpg/png lama boleh punya saudara `<nama>.webp` (`pnpm uploads:optimize`). URL-nya tidak
 * berubah karena tersimpan di snapshot katalog; yang dipilih hanya berkas yang dikirim.
 */
function preferWebpVariant(dir) {
  return (req, res, next) => {
    if (req.path.endsWith('.webp')) return next();
    res.vary('Accept');
    if (!req.get('accept')?.includes('image/webp')) return next();
    const variant = req.path.replace(/\.(jpg|png)$/, '.webp');
    fs.access(path.join(dir, variant), (error) => {
      if (!error) req.url = variant;
      next();
    });
  };
}

/** Produksi: sajikan hasil `vite build` dan fallback SPA ke index.html. */
function mountFrontend(app) {
  const indexHtml = path.join(FRONTEND_DIST, 'index.html');
  if (!fs.existsSync(indexHtml)) return;
  // Berkas build Vite bernama hash isi: aman di-cache setahun. index.html selalu dicek ulang
  // sehingga rilis baru langsung memakai berkas baru.
  app.use(
    '/assets',
    express.static(path.join(FRONTEND_DIST, 'assets'), {
      index: false,
      fallthrough: false,
      maxAge: '365d',
      immutable: true,
    }),
  );
  app.use(express.static(FRONTEND_DIST, { index: false, maxAge: '1h' }));
  app.get(/^(?!\/(api|uploads)\/).*/, (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(indexHtml);
  });
}
