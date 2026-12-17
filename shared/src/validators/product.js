import { z } from 'zod';

import { PRODUCT_CRITERIA_VALUES } from '../constants.js';

export { discountPercent } from '../format.js';

export const LOCAL_PHOTO_PATH =
  /^\/(uploads\/[a-f0-9]{8,64}\.(jpg|png|webp)|placeholder-product\.svg)$/;

/** Batas atas kolom INTEGER PostgreSQL. */
export const MAX_DB_INT = 2_147_483_647;

const kodeSchema = z
  .string()
  .trim()
  .min(1, 'Kode produk wajib diisi.')
  .max(30, 'Kode produk maksimal 30 karakter.')
  .regex(/^[A-Za-z0-9_-]+$/, 'Kode produk hanya boleh huruf, angka, _ atau -.');

const base = z.strictObject({
  grup: z.string().trim().min(1, 'Grup produk wajib diisi.').max(60, 'Grup maksimal 60 karakter.'),
  nama: z
    .string()
    .trim()
    .min(1, 'Nama produk wajib diisi.')
    .max(150, 'Nama maksimal 150 karakter.'),
  kategori: z
    .string()
    .trim()
    .min(1, 'Kategori wajib diisi.')
    .max(60, 'Kategori maksimal 60 karakter.'),
  hargaNormal: z
    .number()
    .int()
    .positive('Harga normal harus bilangan bulat lebih dari 0.')
    .max(MAX_DB_INT, 'Harga normal terlalu besar.'),
  hargaDiskon: z
    .number()
    .int()
    .positive('Harga diskon harus bilangan bulat lebih dari 0.')
    .max(MAX_DB_INT, 'Harga diskon terlalu besar.')
    .nullable()
    .optional(),
  rating: z
    .number()
    .min(0, 'Rating minimal 0.')
    .max(5, 'Rating maksimal 5.')
    .refine((v) => Math.round(v * 10) === v * 10, 'Rating maksimal 1 angka desimal.'),
  jumlahTerjual: z
    .number()
    .int()
    .min(0, 'Jumlah terjual minimal 0.')
    .max(MAX_DB_INT, 'Jumlah terjual terlalu besar.'),
  // Ongkir per produk, ditagih sekali per produk di keranjang. 0 = gratis ongkir.
  ongkir: z
    .number()
    .int('Ongkir harus bilangan bulat.')
    .min(0, 'Ongkir minimal 0.')
    .max(1_000_000, 'Ongkir maksimal Rp 1.000.000.')
    .default(0),
  kriteria: z.enum(PRODUCT_CRITERIA_VALUES, { message: 'Tipe kriteria tidak valid.' }),
  // https eksternal, atau path lokal yang dibuat server sendiri (foto upload / placeholder seed).
  fotoUrl: z
    .string()
    .trim()
    .max(500)
    .superRefine((value, ctx) => {
      if (LOCAL_PHOTO_PATH.test(value)) return;
      if (!URL.canParse(value)) {
        ctx.addIssue({ code: 'custom', message: 'URL foto tidak valid.' });
      } else if (!value.startsWith('https://')) {
        ctx.addIssue({ code: 'custom', message: 'URL foto harus https.' });
      }
    })
    .nullable()
    .optional(),
  deskripsi: z.string().trim().max(1000, 'Deskripsi maksimal 1000 karakter.').nullable().optional(),
  isActive: z.boolean().default(true),
});

function withDiscountRule(schema) {
  return schema.superRefine((val, ctx) => {
    if (val.hargaDiskon !== null && val.hargaDiskon !== undefined) {
      if (val.hargaDiskon >= val.hargaNormal) {
        ctx.addIssue({
          code: 'custom',
          path: ['hargaDiskon'],
          message: 'Harga diskon harus lebih kecil dari harga normal.',
        });
      }
    }
  });
}

export const productCreateSchema = withDiscountRule(base.extend({ kode: kodeSchema }));
export const productUpdateSchema = withDiscountRule(base);
