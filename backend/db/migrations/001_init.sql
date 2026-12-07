-- Skema awal Survei Konsumen v2 (PLAN Lampiran A).
-- Dijalankan oleh migrate.js di dalam satu transaksi. JANGAN diedit setelah dipakai;
-- perubahan berikutnya ditulis di file bernomor baru.

CREATE TYPE gender            AS ENUM ('LAKI_LAKI','PEREMPUAN');
CREATE TYPE respondent_status AS ENUM ('REGISTERED','SURVEYING','SHOPPING','COMPLETED');
CREATE TYPE gender_tag        AS ENUM ('PRIA','WANITA','UNISEX');
CREATE TYPE product_criteria  AS ENUM ('DISKON_BESAR','HARGA_MURAH','HARGA_NORMAL',
  'RATING_TINGGI_HARGA_NORMAL','TERLARIS','PREMIUM_MAHAL','LAINNYA');
CREATE TYPE event_type        AS ENUM ('STAGE_ENTER','STAGE_COMPLETE','PRODUCT_VIEW_OPEN',
  'PRODUCT_VIEW_CLOSE','CART_ADD','CART_QTY_CHANGE','CART_REMOVE','INSUFFICIENT_BALANCE',
  'CATEGORY_FILTER','CHECKOUT_CONFIRM_OPEN','CHECKOUT_CONFIRM_CANCEL','CHECKOUT_SUCCESS');

CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE TABLE admin_users (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email                VARCHAR(191) NOT NULL UNIQUE,
  password_hash        TEXT NOT NULL,
  must_change_password BOOLEAN NOT NULL DEFAULT true,
  failed_login_count   INTEGER NOT NULL DEFAULT 0,
  locked_until         TIMESTAMPTZ,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE settings (
  id                       SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  saldo_awal               INTEGER NOT NULL DEFAULT 500000 CHECK (saldo_awal >= 0),
  catalog_size             INTEGER NOT NULL DEFAULT 20 CHECK (catalog_size > 0),
  dominant_ratio           INTEGER NOT NULL DEFAULT 70 CHECK (dominant_ratio BETWEEN 0 AND 100),
  max_qty_per_product      INTEGER NOT NULL DEFAULT 5 CHECK (max_qty_per_product > 0),
  survey_open              BOOLEAN NOT NULL DEFAULT true,
  randomize_question_order BOOLEAN NOT NULL DEFAULT false,
  randomize_catalog_order  BOOLEAN NOT NULL DEFAULT true,
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor      VARCHAR(191) NOT NULL,
  action     VARCHAR(100) NOT NULL,
  detail     JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_created ON audit_logs (created_at);

CREATE TABLE questions (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code               VARCHAR(20) NOT NULL,
  version            INTEGER NOT NULL DEFAULT 1,
  is_current         BOOLEAN NOT NULL DEFAULT true,
  text               VARCHAR(500) NOT NULL,
  sort_order         INTEGER NOT NULL,
  labels             JSONB,
  is_active          BOOLEAN NOT NULL DEFAULT true,
  is_reverse_coded   BOOLEAN NOT NULL DEFAULT false,
  is_attention_check BOOLEAN NOT NULL DEFAULT false,
  expected_value     SMALLINT CHECK (expected_value BETWEEN 1 AND 6),
  deleted_at         TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (code, version)
);
CREATE INDEX idx_question_current ON questions (is_current, is_active, sort_order);

CREATE TABLE respondents (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seq               INTEGER GENERATED ALWAYS AS IDENTITY UNIQUE,
  token_hash        CHAR(64) NOT NULL UNIQUE,
  resume_code       CHAR(8) NOT NULL UNIQUE,
  nama              VARCHAR(100) NOT NULL,
  tanggal_lahir     DATE NOT NULL,
  usia              INTEGER NOT NULL,
  gender            gender NOT NULL,
  status            respondent_status NOT NULL DEFAULT 'REGISTERED',
  seed              INTEGER NOT NULL,
  saldo_awal        INTEGER CHECK (saldo_awal >= 0),
  question_order    JSONB,
  attention_passed  BOOLEAN,
  ip_hash           CHAR(64),
  ua_hash           CHAR(64),
  dup_flag          BOOLEAN NOT NULL DEFAULT false,
  is_preview        BOOLEAN NOT NULL DEFAULT false,
  started_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  survey_started_at TIMESTAMPTZ,
  survey_done_at    TIMESTAMPTZ,
  shopping_start_at TIMESTAMPTZ,
  finished_at       TIMESTAMPTZ,
  last_active_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_resp_status  ON respondents (status);
CREATE INDEX idx_resp_dup     ON respondents (ip_hash, ua_hash);
CREATE INDEX idx_resp_preview ON respondents (is_preview);

CREATE TABLE answers (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  respondent_id      UUID NOT NULL REFERENCES respondents(id) ON DELETE CASCADE,
  question_id        UUID NOT NULL REFERENCES questions(id),
  value              SMALLINT NOT NULL CHECK (value BETWEEN 1 AND 6),
  question_text_snap VARCHAR(500) NOT NULL,
  answered_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (respondent_id, question_id)
);
CREATE INDEX idx_answer_question ON answers (question_id);

CREATE TABLE products (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode           VARCHAR(30) NOT NULL UNIQUE,
  grup           VARCHAR(100) NOT NULL,
  nama           VARCHAR(150) NOT NULL,
  kategori       VARCHAR(100) NOT NULL,
  gender_tag     gender_tag NOT NULL,
  harga_normal   INTEGER NOT NULL CHECK (harga_normal > 0),
  harga_diskon   INTEGER CHECK (harga_diskon > 0),
  rating         NUMERIC(2,1) NOT NULL CHECK (rating BETWEEN 0 AND 5),
  jumlah_terjual INTEGER NOT NULL CHECK (jumlah_terjual >= 0),
  kriteria       product_criteria NOT NULL,
  foto_url       VARCHAR(2048),
  deskripsi      VARCHAR(1000),
  is_active      BOOLEAN NOT NULL DEFAULT true,
  deleted_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (harga_diskon IS NULL OR harga_diskon < harga_normal)
);
CREATE INDEX idx_product_gender     ON products (gender_tag, is_active);
CREATE INDEX idx_product_grup       ON products (grup);
CREATE INDEX idx_product_kode_lower ON products (lower(kode));

CREATE TABLE product_displays (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  respondent_id UUID NOT NULL REFERENCES respondents(id) ON DELETE CASCADE,
  product_id    UUID NOT NULL,
  position      INTEGER NOT NULL,
  is_dominant   BOOLEAN NOT NULL,
  snapshot      JSONB NOT NULL,
  UNIQUE (respondent_id, product_id),
  UNIQUE (respondent_id, position)
);

CREATE TABLE cart_items (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  respondent_id  UUID NOT NULL REFERENCES respondents(id) ON DELETE CASCADE,
  product_id     UUID NOT NULL,
  qty            INTEGER NOT NULL CHECK (qty > 0),
  first_added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  add_seq        INTEGER NOT NULL,
  UNIQUE (respondent_id, product_id)
);

CREATE TABLE orders (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  respondent_id    UUID NOT NULL UNIQUE REFERENCES respondents(id) ON DELETE CASCADE,
  saldo_awal       INTEGER NOT NULL,
  total_belanja    INTEGER NOT NULL,
  sisa_saldo       INTEGER NOT NULL,
  jumlah_item      INTEGER NOT NULL,
  kriteria_dominan product_criteria,
  kategori_dominan VARCHAR(100),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (sisa_saldo >= 0 AND total_belanja <= saldo_awal AND sisa_saldo = saldo_awal - total_belanja)
);

CREATE TABLE order_items (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id     UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id   UUID NOT NULL,
  kode         VARCHAR(30) NOT NULL,
  grup         VARCHAR(100) NOT NULL,
  nama         VARCHAR(150) NOT NULL,
  kategori     VARCHAR(100) NOT NULL,
  gender_tag   gender_tag NOT NULL,
  kriteria     product_criteria NOT NULL,
  harga_normal INTEGER NOT NULL,
  harga_final  INTEGER NOT NULL,
  qty          INTEGER NOT NULL CHECK (qty > 0),
  subtotal     INTEGER NOT NULL,
  add_seq      INTEGER NOT NULL
);
CREATE INDEX idx_order_items_order ON order_items (order_id);

CREATE TABLE behavior_events (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  respondent_id UUID NOT NULL REFERENCES respondents(id) ON DELETE CASCADE,
  type          event_type NOT NULL,
  product_id    UUID,
  qty           INTEGER,
  duration_ms   INTEGER CHECK (duration_ms BETWEEN 0 AND 1800000),
  meta          JSONB,
  client_ts     TIMESTAMPTZ NOT NULL,
  server_ts     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_event_resp_time ON behavior_events (respondent_id, server_ts);

CREATE TRIGGER trg_admin_users_updated BEFORE UPDATE ON admin_users FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_settings_updated    BEFORE UPDATE ON settings    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_answers_updated     BEFORE UPDATE ON answers     FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_products_updated    BEFORE UPDATE ON products    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
