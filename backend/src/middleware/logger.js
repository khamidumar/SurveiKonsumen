import pino from 'pino';
import { pinoHttp } from 'pino-http';

import { getEnv } from '../config/env.js';

/** Field yang tidak boleh muncul di log (PII & kredensial). */
export const REDACT_PATHS = [
  'req.headers.cookie',
  'req.headers.authorization',
  'res.headers["set-cookie"]',
  '*.password',
  '*.currentPassword',
  '*.newPassword',
  '*.nama',
  '*.tanggalLahir',
  '*.gender',
  '*.pendapatan',
  '*.paylater',
  '*.token',
  '*.resumeCode',
];

let rootLogger = null;

export function getLogger() {
  if (!rootLogger) {
    const env = getEnv();
    rootLogger = pino({
      level: env.LOG_LEVEL ?? (env.NODE_ENV === 'test' ? 'silent' : 'info'),
      redact: { paths: REDACT_PATHS, censor: '[REDACTED]' },
      base: { service: 'survei-backend' },
    });
  }
  return rootLogger;
}

export function httpLogger() {
  return pinoHttp({
    logger: getLogger(),
    genReqId: (req) => req.id,
    customLogLevel: (req, res, err) => {
      if (err || res.statusCode >= 500) return 'error';
      if (res.statusCode >= 400) return 'warn';
      return 'info';
    },
    serializers: {
      // Hanya method + path tanpa query string (query bisa memuat kata kunci pencarian nama).
      req: (req) => ({ id: req.id, method: req.method, url: req.url?.split('?')[0] }),
      res: (res) => ({ statusCode: res.statusCode }),
    },
  });
}
