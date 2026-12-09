import bcrypt from 'bcryptjs';

import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import { apiError } from '../lib/api-error.js';
import { BCRYPT_COST } from '../lib/auth.js';
import * as resets from '../repositories/admin-password-reset.repo.js';
import * as adminUsers from '../repositories/admin-user.repo.js';
import { createAuditLog } from './audit.service.js';

/**
 * Kelola akun admin (PRD v1.17 FR-A-07). Semua admin setara; akun tidak dihapus, hanya
 * dinonaktifkan. Admin tidak bisa mengubah status/password akunnya sendiri dari sini.
 */
function toDto(row, session) {
  return {
    id: row.id,
    email: row.email,
    isActive: row.isActive,
    mustChangePassword: row.mustChangePassword,
    lastLoginAt: row.lastLoginAt,
    createdAt: row.createdAt,
    createdByEmail: row.createdByEmail ?? null,
    isSelf: row.id === session.userId,
  };
}

export async function listAdmins(session) {
  const rows = await adminUsers.listAll(getPool());
  return rows.map((row) => toDto(row, session));
}

export async function createAdmin(session, { email: rawEmail, password }) {
  const email = rawEmail.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const created = await adminUsers.insertAdmin(getPool(), {
    email,
    passwordHash,
    createdBy: session.userId,
  });
  if (!created) throw apiError('CONFLICT', 'Email ini sudah dipakai akun admin lain.');
  await createAuditLog(session.email, 'ADMIN_CREATE_ADMIN', { email });
  return toDto({ ...created, createdByEmail: session.email }, session);
}

function rejectSelf(session, id, message) {
  if (id === session.userId) throw apiError('CONFLICT', message);
}

export async function setAdminStatus(session, id, isActive) {
  rejectSelf(session, id, 'Anda tidak bisa mengubah status akun sendiri.');
  const target = await withTransaction(async (client) => {
    const activeIds = await adminUsers.lockActiveIds(client);
    const admin = await adminUsers.findByIdForUpdate(client, id);
    if (!admin) throw apiError('NOT_FOUND', 'Akun admin tidak ditemukan.');
    if (admin.isActive === isActive) return null;
    if (!isActive && activeIds.length <= 1) {
      throw apiError('CONFLICT', 'Minimal harus ada satu admin aktif.');
    }
    await adminUsers.setActive(client, id, isActive);
    return admin;
  });
  if (target) {
    const action = isActive ? 'ADMIN_ACTIVATE_ADMIN' : 'ADMIN_DEACTIVATE_ADMIN';
    await createAuditLog(session.email, action, { email: target.email });
  }
}

/** Password sementara untuk admin lain (mis. email palsu sehingga tidak bisa lupa password). */
export async function setTempPassword(session, id, password) {
  rejectSelf(session, id, 'Untuk akun sendiri, ganti password lewat menu Akun.');
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const email = await withTransaction(async (client) => {
    const admin = await adminUsers.findByIdForUpdate(client, id);
    if (!admin) throw apiError('NOT_FOUND', 'Akun admin tidak ditemukan.');
    await adminUsers.updatePassword(client, id, {
      passwordHash,
      mustChangePassword: true,
      revokeSessions: true,
    });
    await resets.markAllUsed(client, id);
    return admin.email;
  });
  await createAuditLog(session.email, 'ADMIN_SET_TEMP_PASSWORD', { email });
}
