import { describe, expect, it } from 'vitest';

import { validateEnv } from '../../config/env.js';

const validEnv = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/survei_v2',
  SESSION_SECRET: 'this-is-a-very-long-secret-value-123456',
  HASH_SALT: 'salt-acak-untuk-tes-123',
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: 'password12345',
};

describe('validateEnv', () => {
  it('lulus untuk env valid', () => {
    expect(() => validateEnv(validEnv)).not.toThrow();
  });

  it('SMTP opsional: string kosong dianggap tidak diisi, port & secure dikonversi', () => {
    const empty = validateEnv({ ...validEnv, SMTP_HOST: '', MAIL_FROM: '  ' });
    expect(empty.SMTP_HOST).toBeUndefined();
    expect(empty.MAIL_FROM).toBeUndefined();
    expect(empty.SMTP_PORT).toBe(587);
    const filled = validateEnv({
      ...validEnv,
      SMTP_HOST: 'smtp.gmail.com',
      SMTP_PORT: '465',
      SMTP_SECURE: 'true',
    });
    expect(filled).toMatchObject({
      SMTP_HOST: 'smtp.gmail.com',
      SMTP_PORT: 465,
      SMTP_SECURE: true,
    });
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

  it('HASH_SALT wajib: kosong, terlalu pendek, atau placeholder ditolak saat start', () => {
    expect(() => validateEnv({ ...validEnv, HASH_SALT: undefined })).toThrowError(/HASH_SALT/);
    expect(() => validateEnv({ ...validEnv, HASH_SALT: 'pendek' })).toThrowError(
      /HASH_SALT wajib minimal 16 karakter/,
    );
    expect(() => validateEnv({ ...validEnv, HASH_SALT: 'ganti-dengan-string-acak' })).toThrowError(
      /placeholder/,
    );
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

  it('APP_EXTRA_ORIGINS: daftar dipisah koma, dinormalkan ke origin, tanpa duplikat', () => {
    expect(validateEnv(validEnv).ALLOWED_ORIGINS).toEqual(['http://localhost:5173']);
    const env = validateEnv({
      ...validEnv,
      APP_EXTRA_ORIGINS:
        ' http://10.10.1.106:5173/ , http://localhost:5173,https://survei.kantor.local/x',
    });
    expect(env.APP_ORIGIN).toBe('http://localhost:5173');
    expect(env.ALLOWED_ORIGINS).toEqual([
      'http://localhost:5173',
      'http://10.10.1.106:5173',
      'https://survei.kantor.local',
    ]);
  });

  it('APP_EXTRA_ORIGINS berisi entri bukan URL ditolak', () => {
    expect(() =>
      validateEnv({ ...validEnv, APP_EXTRA_ORIGINS: '10.10.1.106:5173x,*' }),
    ).toThrowError(/APP_EXTRA_ORIGINS/);
  });

  it('kapasitas: PG_POOL_MAX dan plafon rate limit per IP punya bawaan dan bisa diatur', () => {
    expect(validateEnv(validEnv)).toMatchObject({
      PG_POOL_MAX: 20,
      RATE_LIMIT_REGISTER_PER_IP: 300,
      RATE_LIMIT_RESUME_PER_IP: 60,
      RATE_LIMIT_EVENTS_PER_IP: 5000,
    });
    expect(
      validateEnv({ ...validEnv, PG_POOL_MAX: '40', RATE_LIMIT_REGISTER_PER_IP: '1000' }),
    ).toMatchObject({ PG_POOL_MAX: 40, RATE_LIMIT_REGISTER_PER_IP: 1000 });
    expect(() => validateEnv({ ...validEnv, PG_POOL_MAX: '1' })).toThrowError(/PG_POOL_MAX/);
    expect(() => validateEnv({ ...validEnv, RATE_LIMIT_EVENTS_PER_IP: '0' })).toThrowError(
      /RATE_LIMIT_EVENTS_PER_IP/,
    );
  });

  it('menurunkan origin dari APP_URL', () => {
    expect(validateEnv({ ...validEnv, APP_URL: 'http://localhost:5173/x' }).APP_ORIGIN).toBe(
      'http://localhost:5173',
    );
  });
});
