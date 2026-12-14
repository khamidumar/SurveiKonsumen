import bcrypt from 'bcryptjs';

import { getPool } from '../db/pool.js';
import { apiError } from '../lib/api-error.js';
import {
  ADMIN_LOCKOUT_MINUTES,
  ADMIN_LOCKOUT_THRESHOLD,
  BCRYPT_COST,
  createAdminSessionToken,
  readAdminSessionToken,
} from '../lib/auth.js';
import { consume } from '../lib/rate-limit.js';
import * as adminUsers from '../repositories/admin-user.repo.js';
import { createAuditLog } from './audit.service.js';

const WRONG_CREDENTIALS = 'Email atau password yang Anda masukkan salah.';

/** Sesi admin dari token cookie: JWT valid, akun ada & aktif, dan versi sesi cocok. */
/** Seperti `getAdminSession`, tetapi galat database dilempar (bukan dianggap sesi tidak sah). */
export async function readAdminSession(token) {
  const payload = await readAdminSessionToken(token);
  if (!payload) return null;
  const user = await adminUsers.findById(getPool(), payload.sub);
  if (!user?.isActive || user.sessionVersion !== payload.ver) return null;
  return { userId: user.id, email: user.email };
}

export async function getAdminSession(token) {
  return readAdminSession(token).catch(() => null);
}

async function registerFailedLogin(db, admin) {
  const failedLoginCount = admin.failedLoginCount + 1;
  const shouldLock = failedLoginCount >= ADMIN_LOCKOUT_THRESHOLD;
  await adminUsers.setLoginFailure(db, admin.id, {
    failedLoginCount: shouldLock ? 0 : failedLoginCount,
    lockedUntil: shouldLock ? new Date(Date.now() + ADMIN_LOCKOUT_MINUTES * 60 * 1000) : null,
  });
  if (shouldLock) {
    throw apiError(
      'ACCOUNT_LOCKED',
      'Akun admin terkunci selama 15 menit karena terlalu banyak percobaan gagal.',
    );
  }
}

/** Login: rate limit per IP, lockout 5x/15 menit. Mengembalikan token sesi. */
export async function loginAdmin({ email: rawEmail, password, ip }) {
  const db = getPool();
  const email = rawEmail.trim().toLowerCase();

  if (!(await consume('adminLogin', `login:ip:${ip}`))) {
    throw apiError(
      'RATE_LIMITED',
      'Terlalu banyak percobaan login. Silakan coba lagi sebentar lagi.',
    );
  }

  const admin = await adminUsers.findByEmail(db, email);
  if (admin?.lockedUntil && admin.lockedUntil > new Date()) {
    throw apiError(
      'ACCOUNT_LOCKED',
      'Akun admin terkunci sementara karena terlalu banyak percobaan gagal. Silakan coba lagi nanti.',
    );
  }
  if (!admin) throw apiError('UNAUTHORIZED', WRONG_CREDENTIALS);

  const matches = await bcrypt.compare(password, admin.passwordHash);
  if (!matches) {
    await registerFailedLogin(db, admin);
    throw apiError('UNAUTHORIZED', WRONG_CREDENTIALS);
  }

  if (admin.failedLoginCount > 0 || admin.lockedUntil) {
    await adminUsers.resetLoginFailures(db, email);
  }
  // Dicek setelah password benar agar status akun tidak bocor ke penebak password.
  if (!admin.isActive) {
    throw apiError('UNAUTHORIZED', 'Akun ini sudah dinonaktifkan. Hubungi admin lain.');
  }
  await adminUsers.touchLastLogin(db, admin.id);
  const token = await createAdminSessionToken(admin.id, admin.email, admin.sessionVersion);
  return { token, mustChangePassword: admin.mustChangePassword };
}

/**
 * Ganti password sendiri. Sesi di perangkat lain dicabut; token baru dikembalikan agar
 * perangkat ini tetap masuk.
 */
export async function changePassword(session, { currentPassword, newPassword }) {
  const db = getPool();
  const admin = await adminUsers.findById(db, session.userId);
  if (!admin) throw apiError('NOT_FOUND', 'Akun admin tidak ditemukan.');

  const matches = await bcrypt.compare(currentPassword, admin.passwordHash);
  if (!matches) {
    throw apiError('VALIDATION_ERROR', 'Password lama yang Anda masukkan tidak sesuai.');
  }
  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
  const sessionVersion = await adminUsers.updatePassword(db, admin.id, {
    passwordHash,
    mustChangePassword: false,
    revokeSessions: true,
  });
  await createAuditLog(admin.email, 'ADMIN_CHANGE_PASSWORD', { email: admin.email });
  return { token: await createAdminSessionToken(admin.id, admin.email, sessionVersion) };
}

/** Verifikasi password admin yang sedang login (zona bahaya). */
export async function verifyAdminPassword(session, password) {
  const admin = await adminUsers.findById(getPool(), session.userId);
  if (!admin) return false;
  return bcrypt.compare(password, admin.passwordHash);
}

export async function getAdminProfile(session) {
  const admin = await adminUsers.findById(getPool(), session.userId);
  if (!admin) throw apiError('UNAUTHORIZED', 'Sesi admin tidak valid atau sudah kadaluarsa.');
  return { email: admin.email, mustChangePassword: admin.mustChangePassword };
}
