import { z } from 'zod';

import { ALL_EVENT_TYPES, CLIENT_EVENT_TYPES } from '../constants.js';

export const MAX_EVENTS_PER_BATCH = 50;
export const MAX_DURATION_MS = 1_800_000; // 30 menit
export const MAX_META_BYTES = 1024;
export const MAX_META_KEYS = 20;

/** Kunci meta yang tidak boleh dikirim (PII / data sesi). */
const FORBIDDEN_META_KEYS = new Set([
  'nama',
  'name',
  'namalengkap',
  'nama_lengkap',
  'tanggallahir',
  'tanggal_lahir',
  'birthdate',
  'birthday',
  'resumecode',
  'resume_code',
  'kodelanjut',
  'kode_lanjut',
  'email',
  'token',
  'ip',
  'ipaddress',
  'useragent',
  'ua',
  'nik',
]);

const primitiveMetaValue = z.union([
  z.string().max(200),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);

export const eventMetaSchema = z
  .record(z.string().min(1).max(64), primitiveMetaValue)
  .refine((meta) => Object.keys(meta).length <= MAX_META_KEYS, {
    message: `Meta maksimal ${MAX_META_KEYS} kunci.`,
  })
  .refine((meta) => JSON.stringify(meta).length <= MAX_META_BYTES, {
    message: `Meta maksimal ${MAX_META_BYTES} byte.`,
  })
  .refine((meta) => Object.keys(meta).every((key) => !FORBIDDEN_META_KEYS.has(key.toLowerCase())), {
    message: 'Meta tidak boleh berisi data pribadi.',
  });

const clientTsSchema = z
  .string()
  .min(10)
  .max(40)
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: 'clientTs harus tanggal ISO yang valid.',
  });

export const behaviorEventInputSchema = z.strictObject({
  type: z.enum(ALL_EVENT_TYPES),
  productId: z.string().min(1).max(64).optional(),
  qty: z.number().int().min(0).max(999).optional(),
  durationMs: z.number().int().min(0).max(MAX_DURATION_MS).optional(),
  meta: eventMetaSchema.optional(),
  clientTs: clientTsSchema,
});

export const eventsBatchSchema = z.strictObject({
  events: z.array(behaviorEventInputSchema).min(1).max(MAX_EVENTS_PER_BATCH),
});

export function isAllowedClientEvent(type) {
  return CLIENT_EVENT_TYPES.includes(type);
}
