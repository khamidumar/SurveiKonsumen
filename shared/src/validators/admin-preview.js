import { z } from 'zod';

/** Mulai pratinjau: tidak ada isian; body kosong `{}` saja yang diterima. */
export const startPreviewSchema = z.strictObject({});

/** Hapus data pratinjau: wajib mengetik HAPUS (data asli tidak tersentuh). */
export const purgePreviewSchema = z.strictObject({
  confirmation: z.literal('HAPUS'),
});
