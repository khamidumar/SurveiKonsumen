import { z } from 'zod';

/** Kelompok data admin yang bisa berubah. Sinyal SSE hanya memuat nama kelompok ini. */
export const REALTIME_TOPICS = ['respondents', 'products', 'questions', 'settings', 'admins'];

/** Jalur aliran SSE admin (server dan klien). */
export const REALTIME_PATH = '/api/admin/stream';

/** Event ketika sesi admin tidak lagi sah: klien tidak menyambung ulang. */
export const REALTIME_UNAUTHORIZED_EVENT = 'unauthorized';

export const realtimeMessageSchema = z
  .object({
    type: z.literal('changed'),
    topics: z.array(z.enum(REALTIME_TOPICS)).min(1),
  })
  .strict();
