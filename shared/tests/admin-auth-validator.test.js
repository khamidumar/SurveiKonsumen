import { describe, expect, it } from 'vitest';

import {
  forgotPasswordBodySchema,
  resetPasswordBodySchema,
  verifyResetTokenBodySchema,
} from '../src/validators/admin-auth.js';
import {
  adminIdParamsSchema,
  createAdminBodySchema,
  setTempPasswordBodySchema,
  updateAdminStatusBodySchema,
} from '../src/validators/admin-users.js';

const TOKEN = 'A'.repeat(43);

describe('validator lupa/reset password', () => {
  it('forgot: email valid, field asing ditolak', () => {
    expect(forgotPasswordBodySchema.safeParse({ email: ' a@b.co ' }).data).toEqual({
      email: 'a@b.co',
    });
    expect(forgotPasswordBodySchema.safeParse({ email: 'bukan-email' }).success).toBe(false);
    expect(forgotPasswordBodySchema.safeParse({ email: 'a@b.co', x: 1 }).success).toBe(false);
  });

  it('token harus 43 karakter base64url', () => {
    expect(verifyResetTokenBodySchema.safeParse({ token: TOKEN }).success).toBe(true);
    expect(verifyResetTokenBodySchema.safeParse({ token: `${TOKEN}A` }).success).toBe(false);
    expect(verifyResetTokenBodySchema.safeParse({ token: `${'A'.repeat(42)}=` }).success).toBe(
      false,
    );
  });

  it('password baru 10–128 karakter', () => {
    const ok = { token: TOKEN, newPassword: '1234567890' };
    expect(resetPasswordBodySchema.safeParse(ok).success).toBe(true);
    expect(resetPasswordBodySchema.safeParse({ ...ok, newPassword: '123456789' }).success).toBe(
      false,
    );
    expect(resetPasswordBodySchema.safeParse({ ...ok, newPassword: 'x'.repeat(129) }).success).toBe(
      false,
    );
  });
});

describe('validator kelola admin', () => {
  it('akun baru: email + password, strict', () => {
    expect(
      createAdminBodySchema.safeParse({ email: 'x@contoh.local', password: '1234567890' }).success,
    ).toBe(true);
    expect(createAdminBodySchema.safeParse({ email: 'x@contoh.local' }).success).toBe(false);
    expect(
      createAdminBodySchema.safeParse({
        email: 'x@contoh.local',
        password: '1234567890',
        role: 'owner',
      }).success,
    ).toBe(false);
  });

  it('status boolean, id UUID, password sementara minimal 10', () => {
    expect(updateAdminStatusBodySchema.safeParse({ isActive: 'false' }).success).toBe(false);
    expect(updateAdminStatusBodySchema.safeParse({ isActive: false }).success).toBe(true);
    expect(adminIdParamsSchema.safeParse({ id: 'abc' }).success).toBe(false);
    expect(
      adminIdParamsSchema.safeParse({ id: '00000000-0000-4000-8000-000000000000' }).success,
    ).toBe(true);
    expect(setTempPasswordBodySchema.safeParse({ password: 'pendek' }).success).toBe(false);
  });
});
