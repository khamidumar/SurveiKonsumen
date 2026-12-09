import { z } from 'zod';

import { newPasswordSchema } from './admin-auth.js';

export const adminIdParamsSchema = z.strictObject({
  id: z.uuid('ID admin tidak valid.'),
});

/** Email akun admin baru tidak harus aktif, tetapi lupa password hanya bisa lewat email asli. */
export const createAdminBodySchema = z.strictObject({
  email: z.string().trim().email('Format email tidak valid.').max(191, 'Email terlalu panjang.'),
  password: newPasswordSchema,
});

export const updateAdminStatusBodySchema = z.strictObject({
  isActive: z.boolean({ error: 'Status aktif wajib diisi.' }),
});

export const setTempPasswordBodySchema = z.strictObject({
  password: newPasswordSchema,
});
