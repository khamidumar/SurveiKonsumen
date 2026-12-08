import { z } from 'zod';

/** Nilai cookie perangkat `sv_device`: 16 byte acak dalam hex huruf kecil (32 karakter). */
export const deviceIdSchema = z.string().regex(/^[a-f0-9]{32}$/);
