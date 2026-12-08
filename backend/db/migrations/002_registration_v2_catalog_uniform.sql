-- PRD v1.7: data diri tanpa gender (+ pendapatan & PayLater) dan katalog sama untuk semua.
-- Keputusan pemilik 2026-12-08: kolom gender dihapus permanen (lihat docs/DECISIONS.md).
-- Snapshot JSONB lama (product_displays.snapshot) yang masih memuat genderTag dibiarkan.

ALTER TABLE respondents DROP COLUMN gender;
ALTER TABLE respondents
  ADD COLUMN pendapatan TEXT
    CHECK (pendapatan IN ('LT_1JT','1_3JT','3_5JT','5_7JT','7_10JT','GTE_10JT')),
  ADD COLUMN paylater TEXT
    CHECK (paylater IN ('AKTIF_SERING','SESEKALI','PERNAH_BERHENTI','BELUM_TERTARIK',
                        'BELUM_TIDAK_TERTARIK','TIDAK_TAHU'));

DROP INDEX idx_product_gender;
ALTER TABLE products DROP COLUMN gender_tag;
CREATE INDEX idx_product_active ON products (is_active) WHERE deleted_at IS NULL;

ALTER TABLE order_items DROP COLUMN gender_tag;
ALTER TABLE product_displays DROP COLUMN is_dominant;

ALTER TABLE settings DROP COLUMN dominant_ratio, DROP COLUMN catalog_size;

DROP TYPE gender;
DROP TYPE gender_tag;
