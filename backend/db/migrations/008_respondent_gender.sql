-- PRD v1.18: jenis kelamin responden kembali dikumpulkan (dibutuhkan untuk analisis data).
-- Nullable agar responden lama (sebelum migrasi ini) tetap valid; wajib diisi lewat validator Zod.
-- Data gender lama sudah hilang permanen sejak migrasi 002 dan tidak dipulihkan.

ALTER TABLE respondents
  ADD COLUMN gender TEXT CHECK (gender IN ('LAKI_LAKI','PEREMPUAN'));
