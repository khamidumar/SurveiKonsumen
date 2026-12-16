import { z } from 'zod';

import { calculateAge, isAllowedAge, isCalendarDate } from '../age.js';
import { GENDER_VALUES, INCOME_RANGE_VALUES, PAYLATER_VALUES } from '../constants.js';

export const registrationSchema = z.strictObject({
  nama: z
    .string({ message: 'Nama wajib diisi.' })
    .trim()
    .min(2, 'Nama minimal 2 karakter.')
    .max(100, 'Nama maksimal 100 karakter.')
    .regex(
      /^[A-Za-zÀ-ÖØ-öø-ÿ\s.'’-]+$/,
      'Nama hanya boleh berisi huruf, spasi, atau tanda baca umum.',
    ),
  tanggalLahir: z
    .string({ message: 'Tanggal lahir wajib diisi.' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal lahir tidak valid.')
    .superRefine((val, ctx) => {
      const d = new Date(`${val}T00:00:00Z`);
      if (!isCalendarDate(val)) {
        ctx.addIssue({ code: 'custom', message: 'Tanggal lahir tidak valid.' });
        return;
      }
      if (d > new Date()) {
        ctx.addIssue({ code: 'custom', message: 'Tanggal lahir tidak boleh di masa depan.' });
        return;
      }
      if (!isAllowedAge(calculateAge(d))) {
        ctx.addIssue({ code: 'custom', message: 'Usia tidak memenuhi syarat (10–100 tahun).' });
      }
    }),
  gender: z.enum(GENDER_VALUES, { message: 'Pilih jenis kelamin.' }),
  pendapatan: z.enum(INCOME_RANGE_VALUES, { message: 'Pilih rentang pendapatan.' }),
  paylater: z.enum(PAYLATER_VALUES, { message: 'Pilih salah satu jawaban PayLater.' }),
});

/** Form lanjutkan (frontend). Server menormalkan `code` dan menjawab 404 INVALID_CODE bila salah. */
export const resumeSchema = z.strictObject({
  code: z.string().trim().min(1, 'Masukkan kode lanjut Anda.').max(20),
});
