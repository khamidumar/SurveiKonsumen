import path from 'node:path';

import dotenv from 'dotenv';
import { z } from 'zod';

import { REPO_ROOT } from './paths.js';

dotenv.config({ path: path.join(REPO_ROOT, '.env'), quiet: true });

const booleanString = z
  .union([z.boolean(), z.string()])
  .optional()
  .transform((v) => v === true || v === 'true' || v === '1');

/** String opsional; string kosong di .env dianggap tidak diisi. */
const optionalString = z
  .string()
  .optional()
  .transform((v) => v?.trim() || undefined);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL wajib diisi'),
  DATABASE_URL_TEST: z.string().optional(),
  SESSION_SECRET: z
    .string()
    .min(32, 'SESSION_SECRET wajib minimal 32 karakter')
    .refine(
      (val) => !val.includes('ganti-dengan') && !val.includes('rahasia-anda'),
      'SESSION_SECRET tidak boleh menggunakan nilai placeholder bawaan',
    ),
  // Wajib sejak R11: tanpa salt registrasi gagal saat dipakai; lebih baik gagal saat server start.
  // Jangan diganti setelah survei berjalan (hash perangkat lama tidak cocok lagi).
  HASH_SALT: z
    .string({ error: 'HASH_SALT wajib diisi' })
    .min(16, 'HASH_SALT wajib minimal 16 karakter')
    .refine(
      (val) => !val.includes('ganti-dengan'),
      'HASH_SALT tidak boleh nilai placeholder bawaan',
    ),
  ADMIN_EMAIL: z.string().email('ADMIN_EMAIL harus berupa email yang valid').optional(),
  ADMIN_PASSWORD: z.string().min(10, 'ADMIN_PASSWORD minimal 10 karakter').optional(),
  APP_URL: z.string().url('APP_URL harus URL lengkap').default('http://localhost:5173'),
  // Origin tambahan yang diizinkan (dipisah koma), mis. akses dev dari HP lewat IP laptop.
  APP_EXTRA_ORIGINS: z
    .string()
    .optional()
    .transform((v) =>
      (v ?? '')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.string().url('APP_EXTRA_ORIGINS harus berisi URL lengkap, dipisah koma'))),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  UPLOAD_DIR: z.string().default('backend/uploads'),
  TRUST_PROXY: booleanString,
  LOG_LEVEL: z.string().optional(),
  // Kapasitas (PRD §13): ukuran pool PostgreSQL dan plafon rate limit per IP. Batas per IP
  // sengaja longgar karena satu kantor berbagi satu IP; batas ketat dipasang per perangkat.
  PG_POOL_MAX: z.coerce.number().int().min(2).max(200).default(20),
  RATE_LIMIT_REGISTER_PER_IP: z.coerce.number().int().min(1).default(300),
  RATE_LIMIT_RESUME_PER_IP: z.coerce.number().int().min(1).default(60),
  RATE_LIMIT_EVENTS_PER_IP: z.coerce.number().int().min(1).default(5000),
  // SMTP untuk email lupa password admin (PRD v1.17 FR-A-06). Tanpa SMTP_HOST, link reset
  // hanya dicetak ke log server di luar produksi.
  SMTP_HOST: optionalString,
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_SECURE: booleanString,
  SMTP_USER: optionalString,
  SMTP_PASS: optionalString,
  MAIL_FROM: optionalString,
});

/**
 * Validasi env. Melempar Error (bukan process.exit) dan pesan tidak memuat nilai secret.
 */
export function validateEnv(source = process.env) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(
      `Kesalahan konfigurasi Environment Variables (.env): ${details}. Periksa kembali berkas .env.`,
    );
  }
  const parsed = result.data;
  const appOrigin = new URL(parsed.APP_URL).origin;
  const extraOrigins = parsed.APP_EXTRA_ORIGINS.map((url) => new URL(url).origin);
  return {
    ...parsed,
    APP_ORIGIN: appOrigin,
    ALLOWED_ORIGINS: [...new Set([appOrigin, ...extraOrigins])],
    UPLOAD_DIR: path.resolve(REPO_ROOT, parsed.UPLOAD_DIR),
    isProduction: parsed.NODE_ENV === 'production',
  };
}

let cached = null;

/** Env tervalidasi (sekali per proses). */
export function getEnv() {
  if (!cached) cached = validateEnv(process.env);
  return cached;
}

/** Hanya untuk tes: paksa env dibaca ulang. */
export function resetEnvCache() {
  cached = null;
}
