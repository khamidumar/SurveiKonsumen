-- 007: beberapa akun admin setara + lupa password lewat email (PRD v1.17 FR-A-06, FR-A-07).
-- Akun tidak pernah dihapus, hanya dinonaktifkan, agar audit_logs.actor tetap bermakna.
-- session_version ikut di JWT; dinaikkan saat password direset/diatur ulang atau akun
-- dinonaktifkan sehingga sesi lama langsung tidak berlaku.

ALTER TABLE admin_users
  ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN session_version INTEGER NOT NULL DEFAULT 1 CHECK (session_version >= 1),
  ADD COLUMN created_by UUID REFERENCES admin_users(id),
  ADD COLUMN last_login_at TIMESTAMPTZ;

-- Token reset hanya disimpan sebagai hash SHA-256 (hex), sekali pakai, berumur pendek.
CREATE TABLE admin_password_resets (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash    CHAR(64) NOT NULL UNIQUE,
  expires_at    TIMESTAMPTZ NOT NULL,
  used_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_admin_password_resets_admin ON admin_password_resets (admin_user_id);
