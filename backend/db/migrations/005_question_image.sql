-- 005: gambar soal opsional (PRD v1.10 §5.3 FR-S-12, §6.4 FR-A-19a/19b).
-- Gambar adalah bagian stimulus: ganti/hapus gambar pada soal berjawaban membuat versi baru
-- (FR-A-12), dan versi baru karena perubahan teks ikut membawa gambar versi lama.
-- File disimpan di folder upload dengan nama acak; kolom hanya menyimpan path publiknya.

ALTER TABLE questions
  ADD COLUMN image_url TEXT NULL
    CHECK (image_url ~ '^/uploads/[a-f0-9]+\.(jpg|png|webp)$'),
  ADD COLUMN image_alt VARCHAR(200) NULL;

-- Cek "file masih dipakai versi lain?" sebelum menghapus file lama.
CREATE INDEX idx_questions_image_url ON questions (image_url) WHERE image_url IS NOT NULL;
