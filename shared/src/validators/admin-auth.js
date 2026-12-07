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
