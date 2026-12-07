import { z } from 'zod';

export const purgeRespondentsSchema = z.strictObject({
  confirmation: z.literal('HAPUS'),
  password: z.string().min(1, 'Password wajib diisi.'),
});
