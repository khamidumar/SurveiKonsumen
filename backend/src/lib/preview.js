import { getEnv } from '../config/env.js';

export const PREVIEW_COOKIE_NAME = 'preview_mode';
export const PREVIEW_MAX_AGE_SECONDS = 2 * 60 * 60;

/** Cookie penanda pratinjau. Tanpa sesi admin valid, cookie ini tidak memberi hak apa pun. */
export function previewCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: getEnv().isProduction,
    path: '/',
    maxAge: PREVIEW_MAX_AGE_SECONDS * 1000,
  };
}
