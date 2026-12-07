import express from 'express';

const parser = express.json({ limit: '100kb' });

/**
 * Parser JSON yang tidak langsung menolak body rusak: `req.body` dibiarkan undefined
 * agar validasi Zod di route yang menentukan respons (perilaku sama dengan
 * `request.json().catch(() => null)` di aplikasi lama).
 */
export function jsonBody(req, res, next) {
  parser(req, res, (error) => {
    if (error) {
      req.body = undefined;
      req.bodyError = error.type === 'entity.too.large' ? 'too_large' : 'invalid_json';
    }
    next();
  });
}
