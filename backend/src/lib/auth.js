import { SignJWT, jwtVerify } from 'jose';

import { getEnv } from '../config/env.js';

export const ADMIN_SESSION_COOKIE = 'admin_session';
export const ADMIN_SESSION_DURATION_SECONDS = 8 * 60 * 60;
export const ADMIN_LOCKOUT_THRESHOLD = 5;
export const ADMIN_LOCKOUT_MINUTES = 15;
export const ADMIN_JWT_ISSUER = 'survei-admin';
export const BCRYPT_COST = 12;

function jwtKey() {
  return new TextEncoder().encode(getEnv().SESSION_SECRET);
}

/** `ver` = admin_users.session_version; dinaikkan untuk mencabut semua sesi lama. */
export async function createAdminSessionToken(userId, email, sessionVersion) {
  return new SignJWT({ sub: userId, email, ver: sessionVersion })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setIssuer(ADMIN_JWT_ISSUER)
    .setExpirationTime(new Date(Date.now() + ADMIN_SESSION_DURATION_SECONDS * 1000))
    .sign(jwtKey());
}

/** Payload JWT admin yang valid (`{ sub, email, ver }`) atau null. Tidak menyentuh DB. */
export async function readAdminSessionToken(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, jwtKey(), {
      algorithms: ['HS256'],
      issuer: ADMIN_JWT_ISSUER,
    });
    if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') return null;
    if (!Number.isInteger(payload.ver)) return null;
    return { sub: payload.sub, email: payload.email, ver: payload.ver };
  } catch {
    return null;
  }
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: getEnv().isProduction,
    maxAge: ADMIN_SESSION_DURATION_SECONDS * 1000,
  };
}
