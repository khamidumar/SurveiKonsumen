import { createHash, randomBytes } from 'node:crypto';

import bcrypt from 'bcryptjs';

import { getEnv } from '../config/env.js';
import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import { apiError } from '../lib/api-error.js';
import { BCRYPT_COST } from '../lib/auth.js';
import { buildPasswordResetEmail, buildResetUrl } from '../lib/emails/password-reset.js';
import { sendMail } from '../lib/mailer.js';
import { consume } from '../lib/rate-limit.js';
import { getLogger } from '../middleware/logger.js';
import * as resets from '../repositories/admin-password-reset.repo.js';
import * as adminUsers from '../repositories/admin-user.repo.js';
import { createAuditLog } from './audit.service.js';

export const RESET_TOKEN_TTL_MINUTES = 30;
const INVALID_LINK = 'Link reset password sudah tidak berlaku atau tidak valid. Minta link baru.';
const TOO_MANY = 'Terlalu banyak permintaan. Silakan coba lagi beberapa menit lagi.';

/** SHA-256 hex dari token; hanya hash ini yang disimpan di DB. */
export function hashResetToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

let pendingDelivery = Promise.resolve();

/** Hanya untuk tes: tunggu email terakhir selesai diproses. */
export function waitForPendingMail() {
  return pendingDelivery;
}

async function deliverResetEmail(admin, token) {
  const env = getEnv();
  const resetUrl = buildResetUrl(env.APP_URL, token);
  const message = buildPasswordResetEmail({ resetUrl, expiresInMinutes: RESET_TOKEN_TTL_MINUTES });
  const { delivered } = await sendMail({ to: admin.email, ...message });
  if (delivered) return;
  const logger = getLogger();
  if (env.isProduction) {
    logger.error(
      { adminId: admin.id },
      '[mail] SMTP belum diatur; email reset password tidak terkirim',
    );
  } else {
    logger.warn(
      { adminId: admin.id, resetUrl },
      '[mail] SMTP belum diatur; link reset (khusus dev)',
    );
  }
}

/**
 * Minta link reset. Selalu selesai tanpa pesan berbeda (email terdaftar atau tidak) agar
 * keberadaan akun tidak bocor. Email dikirim di latar belakang supaya waktu respons sama.
 */
export async function requestReset({ email: rawEmail, ip }) {
  const email = rawEmail.trim().toLowerCase();
  const allowed =
    (await consume('adminForgot', `forgot:ip:${ip}`)) &&
    (await consume('adminForgot', `forgot:email:${email}`));
  if (!allowed) throw apiError('RATE_LIMITED', TOO_MANY);

  const db = getPool();
  const admin = await adminUsers.findByEmail(db, email);
  if (!admin?.isActive) return;

  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);
  await withTransaction((client) =>
    resets.replaceToken(client, {
      adminUserId: admin.id,
      tokenHash: hashResetToken(token),
      expiresAt,
    }),
  );
  await createAuditLog(admin.email, 'ADMIN_REQUEST_PASSWORD_RESET', { email: admin.email });
  pendingDelivery = deliverResetEmail(admin, token).catch((error) => {
    getLogger().error(
      { adminId: admin.id, code: error?.code },
      '[mail] Gagal mengirim email reset password',
    );
  });
}

async function guardReset(ip) {
  if (!(await consume('adminReset', `reset:ip:${ip}`))) throw apiError('RATE_LIMITED', TOO_MANY);
}

/** Cek link sebelum form ditampilkan; mengembalikan email akun pemilik link. */
export async function verifyResetToken(token, ip) {
  await guardReset(ip);
  const row = await resets.findValid(getPool(), hashResetToken(token));
  if (!row) throw apiError('INVALID_TOKEN', INVALID_LINK);
  return { email: row.email };
}

/** Pakai link: ganti password, cabut semua sesi, link (dan link lain) tidak bisa dipakai lagi. */
export async function resetPassword({ token, newPassword, ip }) {
  await guardReset(ip);
  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
  const email = await withTransaction(async (client) => {
    const row = await resets.findValidForUpdate(client, hashResetToken(token));
    if (!row) throw apiError('INVALID_TOKEN', INVALID_LINK);
    await adminUsers.updatePassword(client, row.adminUserId, {
      passwordHash,
      mustChangePassword: false,
      revokeSessions: true,
    });
    await resets.markAllUsed(client, row.adminUserId);
    return row.email;
  });
  await createAuditLog(email, 'ADMIN_RESET_PASSWORD', { email });
}
