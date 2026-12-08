import crypto from 'node:crypto';

import { deviceIdSchema } from '@survei/shared/validators/device.js';

import { getEnv } from '../config/env.js';
import { hashWithSalt } from './respondent-session.js';

export const DEVICE_COOKIE_NAME = 'sv_device';
export const DEVICE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

/** 16 byte CSPRNG → 32 karakter hex. Tidak membawa data pribadi apa pun. */
export function generateDeviceId() {
  return crypto.randomBytes(16).toString('hex');
}

export function isValidDeviceId(value) {
  return deviceIdSchema.safeParse(value).success;
}

/** Yang disimpan di DB hanya hash ber-salt (HASH_SALT), sama seperti hash IP/UA. */
export function hashDeviceId(deviceId) {
  return hashWithSalt(`device:${deviceId}`);
}

export function deviceCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: getEnv().isProduction,
    path: '/',
    maxAge: DEVICE_MAX_AGE_SECONDS * 1000,
  };
}
