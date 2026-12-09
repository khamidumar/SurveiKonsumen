import bcrypt from 'bcryptjs';
import request from 'supertest';

import { createApp } from '../../app.js';
import { getEnv } from '../../config/env.js';
import { getPool } from '../../db/pool.js';
import { createAdminSessionToken } from '../../lib/auth.js';
import { resetRateLimiters } from '../../lib/rate-limit.js';
import * as adminUsers from '../../repositories/admin-user.repo.js';

let app;
export function testApp() {
  if (!app) app = createApp();
  return app;
}

export function api() {
  return request(testApp());
}

export const ORIGIN = () => getEnv().APP_ORIGIN;

export function resetLimits() {
  resetRateLimiters();
}

/** Pastikan admin tes ada; kembalikan { id, email, cookie }. */
export async function ensureAdmin(
  email = 'admin-test@survei.test',
  password = 'kata-sandi-uji-123',
) {
  const passwordHash = await bcrypt.hash(password, 4);
  await adminUsers.upsertForTesting(getPool(), { email, passwordHash, mustChangePassword: false });
  const admin = await adminUsers.findByEmail(getPool(), email);
  const token = await createAdminSessionToken(admin.id, admin.email, admin.sessionVersion);
  return { id: admin.id, email, password, cookie: `admin_session=${token}` };
}
