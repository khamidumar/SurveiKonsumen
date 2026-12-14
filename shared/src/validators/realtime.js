import { z } from 'zod';

/** Kelompok data admin yang bisa berubah. Sinyal WebSocket hanya memuat nama kelompok ini. */
export const REALTIME_TOPICS = ['respondents', 'products', 'questions', 'settings', 'admins'];

/** Jalur WebSocket admin (server dan klien). */
export const REALTIME_PATH = '/api/admin/ws';

/** Kode tutup koneksi ketika sesi admin tidak lagi sah: klien tidak menyambung ulang. */
export const REALTIME_UNAUTHORIZED_CODE = 4401;

export const realtimeMessageSchema = z
  .object({
    type: z.literal('changed'),
    topics: z.array(z.enum(REALTIME_TOPICS)).min(1),
  })
  .strict();
