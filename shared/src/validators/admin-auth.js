import { z } from 'zod';

export const loginBodySchema = z.strictObject({
  email: z.string().email('Format email tidak valid.'),
  password: z.string().min(1, 'Password wajib diisi.').max(128, 'Password terlalu panjang.'),
});

export const changePasswordBodySchema = z.strictObject({
  currentPassword: z
    .string()
    .min(1, 'Password lama wajib diisi.')
    .max(128, 'Password terlalu panjang.'),
  newPassword: z
    .string()
    .min(10, 'Password baru minimal 10 karakter.')
    .max(128, 'Password baru terlalu panjang.'),
});

/** Password baru (reset, akun baru, password sementara): sama dengan aturan ganti password. */
export const newPasswordSchema = z
  .string()
  .min(10, 'Password minimal 10 karakter.')
  .max(128, 'Password terlalu panjang.');

/** Token reset dari link email: 32 byte base64url = 43 karakter. */
const resetTokenSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{43}$/, 'Link reset password tidak valid.');

export const forgotPasswordBodySchema = z.strictObject({
  email: z.string().trim().email('Format email tidak valid.').max(191, 'Email terlalu panjang.'),
});

export const verifyResetTokenBodySchema = z.strictObject({
  token: resetTokenSchema,
});

export const resetPasswordBodySchema = z.strictObject({
  token: resetTokenSchema,
  newPassword: newPasswordSchema,
});
