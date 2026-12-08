-- 004: jenis soal, bagian, opsi pilihan ganda, dan soal per halaman (PRD v1.9 §5.3, §6.3, §6.4).
-- Nilai jawaban tetap SMALLINT 1–6 (CHECK lama): Likert = skala, pilihan ganda = nomor opsi
-- (A=1 … F=6). Lebih dari 6 opsi membutuhkan migrasi baru.

ALTER TABLE questions
  ADD COLUMN type TEXT NOT NULL DEFAULT 'LIKERT' CHECK (type IN ('LIKERT', 'CHOICE')),
  ADD COLUMN section VARCHAR(100) NULL,
  ADD COLUMN options JSONB NULL,
  ADD COLUMN other_option SMALLINT NULL CHECK (other_option BETWEEN 1 AND 6);

-- Konsistensi: soal pilihan wajib punya 2–6 opsi; soal Likert tidak punya opsi.
ALTER TABLE questions ADD CONSTRAINT questions_choice_options_chk CHECK (
  (type = 'LIKERT' AND options IS NULL AND other_option IS NULL)
  OR (type = 'CHOICE'
      AND jsonb_typeof(options) = 'array'
      AND jsonb_array_length(options) BETWEEN 2 AND 6
      AND (other_option IS NULL OR other_option <= jsonb_array_length(options)))
);

-- Teks isian untuk opsi "lain" (hanya bermakna bila value = other_option soal).
ALTER TABLE answers ADD COLUMN other_text VARCHAR(200) NULL;

ALTER TABLE settings
  ADD COLUMN pagination_mode TEXT NOT NULL DEFAULT 'SECTION'
    CHECK (pagination_mode IN ('SECTION', 'FIXED')),
  ADD COLUMN questions_per_page SMALLINT NOT NULL DEFAULT 10
    CHECK (questions_per_page IN (5, 10, 15));
