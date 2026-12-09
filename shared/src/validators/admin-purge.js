import { z } from 'zod';

export const purgeRespondentsSchema = z.strictObject({
  confirmation: z.literal('HAPUS'),
  password: z.string().min(1, 'Password wajib diisi.'),
});

/** Hapus responden terpilih: 1-100 id unik, konfirmasi `HAPUS`, dan password admin. */
export const deleteRespondentsSchema = z.strictObject({
  ids: z
    .array(z.uuid('ID responden tidak valid.'))
    .min(1, 'Pilih minimal satu responden.')
    .max(100, 'Maksimal 100 responden sekali hapus.')
    .refine((ids) => new Set(ids).size === ids.length, 'ID responden tidak boleh ganda.'),
  confirmation: z.literal('HAPUS'),
  password: z.string().min(1, 'Password wajib diisi.'),
});
