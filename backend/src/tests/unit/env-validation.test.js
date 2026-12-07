import { describe, expect, it } from 'vitest';

import { validateEnv } from '../../config/env.js';

const validEnv = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/survei_v2',
  SESSION_SECRET: 'this-is-a-very-long-secret-value-123456',
  HASH_SALT: 'salt',
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: 'password12345',
};

describe('validateEnv', () => {
  it('lulus untuk env valid', () => {
    expect(() => validateEnv(validEnv)).not.toThrow();
  });

  it('melempar Error (bukan process.exit) saat DATABASE_URL kosong', () => {
    expect(() => validateEnv({ ...validEnv, DATABASE_URL: '' })).toThrowError(
      /Kesalahan konfigurasi Environment Variables/,
    );
  });

  it('melempar Error saat SESSION_SECRET terlalu pendek/placeholder', () => {
    expect(() => validateEnv({ ...validEnv, SESSION_SECRET: 'short' })).toThrowError(
      /SESSION_SECRET/,
    );
    expect(() =>
      validateEnv({
        ...validEnv,
        SESSION_SECRET: 'ganti-dengan-secret-yang-panjang-sekali-123456',
      }),
    ).toThrowError(/SESSION_SECRET/);
  });

  it('melempar Error saat ADMIN_EMAIL tidak valid', () => {
    expect(() => validateEnv({ ...validEnv, ADMIN_EMAIL: 'bukan-email' })).toThrowError(
      /ADMIN_EMAIL/,
    );
  });

  it('pesan error tidak menyertakan nilai secret', () => {
    const secret = 'super-secret-value-DO-NOT-LEAK-1234567890';
    let msg = '';
    try {
      validateEnv({ ...validEnv, SESSION_SECRET: 'short', HASH_SALT: secret });
    } catch (err) {
      msg = err.message;
    }
    expect(msg).not.toContain(secret);
    expect(msg).not.toContain('short');
    expect(msg).toContain('SESSION_SECRET');
  });

  it('menurunkan origin dari APP_URL', () => {
    expect(validateEnv({ ...validEnv, APP_URL: 'http://localhost:5173/x' }).APP_ORIGIN).toBe(
      'http://localhost:5173',
    );
  });
});
