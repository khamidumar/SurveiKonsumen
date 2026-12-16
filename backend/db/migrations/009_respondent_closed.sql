-- Responden yang belum selesai dapat "dianggap selesai" (PRD v1.29, FR-A-14): lewat tombol admin
-- (closed_at) atau otomatis setelah tidak aktif auto_close_days hari (0 = otomatis mati).
-- Status, jawaban, dan ekspor tidak berubah.

ALTER TABLE respondents ADD COLUMN closed_at TIMESTAMPTZ;

ALTER TABLE settings
  ADD COLUMN auto_close_days INTEGER NOT NULL DEFAULT 2
  CHECK (auto_close_days BETWEEN 0 AND 365);
