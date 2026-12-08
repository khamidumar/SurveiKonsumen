-- 003: penanda perangkat responden (PRD v1.8 §5.2/§7).
-- Di jaringan kantor ratusan responden berbagi satu IP publik, jadi deteksi duplikat dan
-- rate limit memakai cookie perangkat acak (`sv_device`), bukan IP + User-Agent.
-- Yang disimpan hanya hash ber-salt dari nilai cookie, tidak pernah nilai mentahnya.
ALTER TABLE respondents ADD COLUMN device_hash TEXT NULL;

CREATE INDEX idx_respondent_device_hash ON respondents (device_hash)
  WHERE device_hash IS NOT NULL;
