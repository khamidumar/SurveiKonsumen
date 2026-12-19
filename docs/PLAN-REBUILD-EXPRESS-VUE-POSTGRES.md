# Plan Pengerjaan Ulang — Express.js + Vue.js + PostgreSQL (JavaScript)

| Atribut            | Nilai                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tujuan             | Membangun ulang aplikasi **Survei Konsumen — Simulasi Belanja Marketplace** dengan stack baru, dengan **fungsi 100% sama** dengan sistem saat ini |
| Acuan perilaku     | `PRD.md` v1.5 + `docs/DECISIONS.md` di repo lama (`d:\survei`, commit `5df37da`)                                                                  |
| Implementasi acuan | Kode repo lama (`src/lib/**`, `src/tests/**`, `e2e/**`) dipakai sebagai **referensi** logika dan tes                                              |
| Pembaca            | Pemilik repo dan AI agent di sesi pengerjaan ulang                                                                                                |
| Tanggal            | 7 Desember 2026 (revisi 4: JavaScript, PostgreSQL tanpa ORM, library frontend lengkap)                                                            |

> **Prinsip utama:** yang berubah hanya _framework_. Aturan bisnis (PRD §7), algoritma katalog (§10), format ekspor (§11), kode error (Lampiran B), keamanan (§13), dan microcopy **tidak berubah**. Setiap perbedaan perilaku dianggap bug.

---

## 1. Stack Baru

| Area          | Lama                   | Baru                                                                                                                      | Catatan                                                                                                                               |
| ------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Struktur      | Next.js monolit        | **pnpm workspace**: `backend/` + `frontend/` + `shared/`                                                                  | Folder backend dan frontend terpisah tegas                                                                                            |
| Bahasa        | TypeScript strict      | **JavaScript (ES Modules, Node 22+)**                                                                                     | Tanpa TypeScript. Keamanan data dijaga Zod di setiap batas sistem                                                                     |
| Backend       | Next Route Handlers    | **Express 5**                                                                                                             | Express 5 menangani error `async` otomatis                                                                                            |
| Akses DB      | Prisma                 | **`pg` (node-postgres) langsung (SQL mentah berparameter)**                                                               | Tanpa ORM. Lapisan _repository_ per tabel                                                                                             |
| Migrasi       | `prisma migrate`       | **File `.sql` bernomor + runner kecil** (`backend/db/migrate.js`)                                                         | Tabel `schema_migrations` mencatat yang sudah dijalankan                                                                              |
| Database      | PostgreSQL             | **PostgreSQL 16+** (tetap)                                                                                                | Dev memakai PostgreSQL 19 native Windows yang sudah terpasang. Database **baru** terpisah dari aplikasi lama (§4)                     |
| Frontend      | React 19 + App Router  | **Vue 3 (`<script setup>`) + Vite**                                                                                       | SPA                                                                                                                                   |
| Routing FE    | App Router             | **Vue Router 4**                                                                                                          | Guard status lewat `beforeEach` + `/api/me`                                                                                           |
| State klien   | Zustand                | **Pinia**                                                                                                                 |                                                                                                                                       |
| Data server   | TanStack Query (React) | **@tanstack/vue-query**                                                                                                   | Cache `/api/me`, katalog, keranjang                                                                                                   |
| UI            | Tailwind + shadcn/ui   | **Tailwind CSS 3.4 + shadcn-vue (Reka UI)** + `class-variance-authority`, `clsx`, `tailwind-merge`, `tailwindcss-animate` | shadcn-vue dipasang dengan `"typescript": false` di `components.json` → komponen dihasilkan sebagai JS. Token tema lama dipakai ulang |
| Toast         | —                      | **vue-sonner**                                                                                                            | Toast bawaan shadcn-vue, sudah `aria-live`                                                                                            |
| Ikon          | lucide-react           | **lucide-vue-next**                                                                                                       |                                                                                                                                       |
| Font          | `next/font`            | **@fontsource**                                                                                                           | Font admin hanya dimuat di chunk admin                                                                                                |
| Validasi      | Zod                    | **Zod** (di `shared/`, dipakai BE & FE)                                                                                   |                                                                                                                                       |
| Auth admin    | bcryptjs + jose        | **sama**                                                                                                                  |                                                                                                                                       |
| Excel         | exceljs                | **exceljs**                                                                                                               |                                                                                                                                       |
| Gambar        | sharp                  | **sharp + multer**                                                                                                        |                                                                                                                                       |
| Rate limit    | rate-limiter-flexible  | **sama**                                                                                                                  |                                                                                                                                       |
| Keamanan HTTP | headers Next           | **helmet** + `cookie-parser`                                                                                              |                                                                                                                                       |
| Logging       | console                | **pino + pino-http**                                                                                                      | JSON, `requestId`, redaksi PII                                                                                                        |
| Tes           | Vitest + Playwright    | **Vitest + Supertest** (BE), **Vitest + @vue/test-utils** (FE), **Playwright** (E2E)                                      |                                                                                                                                       |

**Pengganti TypeScript:** karena tidak ada pemeriksa tipe, disiplin berikut wajib:

- Setiap input dari luar (request, query, params, file impor, env, `localStorage`) divalidasi **Zod `.strict()`** sebelum dipakai.
- Setiap baris DB dibentuk ulang oleh fungsi `mapRow` di repository (boolean, JSON, angka) sehingga service selalu menerima objek berbentuk pasti.
- ESLint dengan aturan ketat (`no-undef`, `no-unused-vars`, `eqeqeq`, `no-implicit-coercion`, `eslint-plugin-vue` recommended).
- Gerbang kualitas menjadi `pnpm lint && pnpm test` (tanpa `typecheck`), ditambah `pnpm test:e2e` mulai R4.

---

## 2. Struktur Folder Target

```
survei-konsumen/
├─ AGENTS.md                       # disesuaikan ke stack baru (tugas R0)
├─ PRD.md                          # v1.6: §4, §8.1, §14 diganti; perilaku tetap
├─ docs/
│  ├─ DECISIONS.md
│  └─ PLAN-REBUILD-EXPRESS-VUE-POSTGRES.md
├─ docker-compose.yml              # opsional: postgres:16
├─ .env.example
├─ package.json                    # skrip root
├─ pnpm-workspace.yaml             # packages: backend, frontend, shared
├─ eslint.config.js  .prettierrc.json
├─ e2e/                            # Playwright
│  ├─ helpers/
│  └─ *.spec.js
│
├─ shared/                         # kode murni dipakai backend & frontend (tanpa Node API)
│  ├─ package.json                 # name: @survei/shared, "type": "module"
│  └─ src/
│     ├─ validators/               # skema Zod
│     ├─ constants.js              # enum, batas, MIN_AGE/MAX_AGE
│     ├─ error-codes.js            # kode error Lampiran B + pesan Indonesia
│     ├─ money.js                  # "Rp 1.250.000" (integer)
│     └─ format.js                 # "1,2rb+", persen diskon
│
├─ backend/
│  ├─ package.json                 # name: @survei/backend, "type": "module"
│  ├─ vitest.config.js
│  ├─ db/
│  │  ├─ migrations/
│  │  │  ├─ 001_init.sql           # seluruh tabel (Lampiran A)
│  │  │  └─ 002_....sql            # perubahan berikutnya, JANGAN edit file lama
│  │  ├─ migrate.js                # jalankan migrasi yang belum tercatat, per file dalam transaksi
│  │  ├─ reset.js                  # dev/test saja: drop semua tabel lalu migrate
│  │  ├─ seed.js                   # admin + setting + soal + produk (idempoten)
│  │  └─ seed-demo.js              # 12 responden [DEMO] (dev-only)
│  ├─ uploads/                     # git-ignored (foto + temp/)
│  └─ src/
│     ├─ server.js                 # listen()
│     ├─ app.js                    # createApp(): middleware + router (dipakai Supertest)
│     ├─ config/env.js             # validasi env Zod saat startup
│     ├─ db/
│     │  ├─ pool.js                # pg Pool + type parser (§5)
│     │  ├─ transaction.js         # withTransaction(fn) + retry deadlock
│     │  └─ ids.js                 # newId() = crypto.randomUUID()
│     ├─ repositories/             # SATU-SATUNYA tempat SQL ditulis
│     │  ├─ admin-user.repo.js  setting.repo.js  audit.repo.js
│     │  ├─ question.repo.js  answer.repo.js  respondent.repo.js
│     │  ├─ product.repo.js  display.repo.js  cart.repo.js
│     │  ├─ order.repo.js  event.repo.js  export.repo.js
│     ├─ middleware/
│     │  ├─ request-id.js  logger.js  security-headers.js
│     │  ├─ origin-check.js        # CSRF: cek Origin untuk POST/PUT/PATCH/DELETE
│     │  ├─ rate-limit.js
│     │  ├─ require-admin.js       # 401 tanpa sesi admin
│     │  ├─ require-respondent.js  # cookie rid → req.respondent; cek status
│     │  ├─ validate.js            # validate({ body, query, params })
│     │  ├─ upload.js              # multer: batas ukuran/jumlah
│     │  └─ error-handler.js
│     ├─ routes/                   # definisi path + middleware → controller
│     │  ├─ index.js  health.routes.js  respondent.routes.js  survey.routes.js
│     │  ├─ shop.routes.js  events.routes.js  preview.routes.js
│     │  └─ admin/ (auth, settings, stats, questions, question-import, products,
│     │            product-import, product-photos, respondents, export, danger, preview)
│     ├─ controllers/              # tipis: input tervalidasi → service → respons
│     ├─ services/                 # aturan bisnis + transaksi
│     │  ├─ respondent  survey  question  catalog  cart  order  behavior
│     │  ├─ product  settings  stats  export  purge  preview  audit  (.service.js)
│     ├─ lib/                      # fungsi murni (port dari repo lama)
│     │  ├─ age.js  prng.js  time.js  session.js  auth.js  api-error.js
│     │  ├─ catalog/algorithm.js   # §10
│     │  ├─ dominant.js            # BR-10
│     │  ├─ product-snapshot.js
│     │  ├─ excel/  (parse, export-sheets, export, sanitize, import-token)
│     │  └─ storage/ (driver, local-driver, image, photo-import)
│     └─ tests/
│        ├─ setup.js  global-setup.js  helpers/
│        ├─ unit/*.test.js
│        └─ integration/*.test.js
│
└─ frontend/
   ├─ package.json                 # name: @survei/frontend
   ├─ vite.config.js               # proxy /api & /uploads → backend (dev)
   ├─ tailwind.config.js  postcss.config.js
   ├─ index.html
   ├─ public/placeholder-product.svg
   └─ src/
      ├─ main.js  App.vue
      ├─ router/  index.js  respondent-guard.js  admin-guard.js
      ├─ api/     http.js  respondent.js  survey.js  shop.js  events.js  admin/*.js
      ├─ stores/  registration-draft.js  survey.js  cart.js  admin-ui.js  toast.js
      ├─ composables/  useBehaviorLog  useBeforeUnload  useReducedMotion  useCountUp  useAutosave
      ├─ lib/events/   antrean + batching + sendBeacon
      ├─ styles/  base.css (tema responden)  admin-theme.css (tema admin terang/gelap)
      ├─ components/
      │  ├─ ui/          hasil `shadcn-vue add` (JS): button, input, label, card, badge, select, switch,
      │  │               dialog, sheet (keranjang HP), alert-dialog, table, tabs, sonner, skeleton
      │  ├─ common/      DataTable, Pagination, ConfirmDialog, EmptyState, ErrorState (dibangun dari ui/)
      │  ├─ respondent/  ResumeCodeBadge, PreviewPill
      │  ├─ survey/      LikertCard, LikertPills, ProgressBar, SaveIndicator
      │  ├─ shop/        WalletHeader, ProductCard, QuickViewModal, CartPanel, CheckoutDialog, CategoryChips, Receipt
      │  └─ admin/       AdminSidebar, AdminHeader, AdminMenuSheet, nav-items.js
      ├─ layouts/  PublicLayout.vue  RespondentLayout.vue  AdminLayout.vue
      └─ pages/
         ├─ public/      LandingPage, StartPage, ResumePage, ClosedPage
         ├─ respondent/  SurveyPage, ShopPage, DonePage
         └─ admin/       LoginPage, DashboardPage, SettingsPage, AccountPage, QuestionsPage,
                         QuestionImportPage, ProductsPage, ProductImportPage, ProductPhotoBulkPage,
                         RespondentsPage, RespondentDetailPage, PreviewPage
```

**Aturan struktur**

- `backend` dan `frontend` tidak saling mengimpor. Kode bersama **hanya** lewat `@survei/shared`.
- `shared` tidak boleh memakai Node API, `pg`, Express, atau Vue.
- Lapisan backend: `route → middleware → controller → service → repository → PostgreSQL`.
- **SQL hanya boleh ada di `repositories/`** (plus file migrasi). Service tidak menulis SQL.
- Hindari file > 300 baris dan fungsi > 60 baris.

---

## 3. Dependensi yang Dipasang

> Pakai versi stabil terbaru saat instalasi, kunci lewat `pnpm-lock.yaml`. Tailwind tetap **3.4** agar token warna lama bisa dipakai ulang.

**Root (dev):** `eslint`, `@eslint/js`, `globals`, `eslint-plugin-vue`, `prettier`, `prettier-plugin-tailwindcss`, `@playwright/test`, `@axe-core/playwright`, `exceljs` (verifikasi ekspor di e2e)

**shared:** `zod` · dev: `vitest`

**backend:**

- deps: `express`, `pg`, `zod`, `bcryptjs`, `jose`, `cookie-parser`, `helmet`, `multer`, `sharp`, `exceljs`, `rate-limiter-flexible`, `pino`, `pino-http`, `dotenv`, `@survei/shared`
- dev: `vitest`, `supertest`, `nodemon` (atau `node --watch`)

**frontend:**

- deps: `vue`, `vue-router`, `pinia`, `@tanstack/vue-query`, `reka-ui`, `lucide-vue-next`, `class-variance-authority`, `clsx`, `tailwind-merge`, `vue-sonner`, `@vueuse/core`, `@fontsource/plus-jakarta-sans`, `@fontsource/bebas-neue`, `@fontsource/poppins`, `zod`, `@survei/shared`
- dev: `vite`, `@vitejs/plugin-vue`, `tailwindcss@3.4`, `postcss`, `autoprefixer`, `tailwindcss-animate`, `vitest`, `@vue/test-utils`, `jsdom`

```bash
pnpm --filter @survei/backend add express pg zod bcryptjs jose cookie-parser helmet multer sharp exceljs rate-limiter-flexible pino pino-http dotenv
pnpm --filter @survei/backend add -D vitest supertest
pnpm --filter @survei/frontend add vue vue-router pinia @tanstack/vue-query reka-ui lucide-vue-next class-variance-authority clsx tailwind-merge vue-sonner @vueuse/core @fontsource/plus-jakarta-sans @fontsource/bebas-neue @fontsource/poppins zod
pnpm --filter @survei/frontend add -D vite @vitejs/plugin-vue tailwindcss@3.4 postcss autoprefixer tailwindcss-animate vitest @vue/test-utils jsdom
# lalu, di folder frontend: inisialisasi shadcn-vue (pilih JavaScript, Tailwind 3) dan tambah komponen
pnpm dlx shadcn-vue@latest init
pnpm dlx shadcn-vue@latest add button input label card badge select switch dialog sheet alert-dialog table tabs sonner skeleton
```

pnpm 12 memblokir postinstall: izinkan `esbuild` dan `sharp` lewat `allowBuilds` di `pnpm-workspace.yaml`.

**Sengaja tidak dipakai:** TypeScript, Prisma/ORM apa pun (Sequelize, Knex, TypeORM), library komponen UI lain selain shadcn-vue (PrimeVue, Vuetify), `xlsx`/SheetJS, `axios`, library animasi, library drag-and-drop.

---

## 4. Skrip, Env, dan Cara Jalan

| Skrip root                 | Isi                                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `dev`                      | jalankan backend (`node --watch src/server.js`) dan frontend (`vite`) paralel                                   |
| `build`                    | `vite build` untuk frontend (backend JS tidak perlu build)                                                      |
| `start`                    | `node backend/src/server.js` (melayani API + `frontend/dist`)                                                   |
| `lint`                     | `eslint .`                                                                                                      |
| `test`                     | `pnpm -r test`                                                                                                  |
| `test:e2e`                 | `playwright test`                                                                                               |
| `format`                   | `prettier --write .`                                                                                            |
| `db:up`                    | `docker compose up -d` (opsional)                                                                               |
| `db:migrate`               | `node backend/db/migrate.js`                                                                                    |
| `db:reset`                 | `node backend/db/reset.js` (menolak bila `NODE_ENV=production` atau nama DB bukan `survei_v2`/`survei_v2_test`) |
| `db:seed` / `db:seed:demo` | `node backend/db/seed.js` / `node backend/db/seed-demo.js --yes`                                                |

**`.env.example`**

```
DATABASE_URL="postgresql://survei:survei@localhost:5432/survei_v2"
DATABASE_URL_TEST="postgresql://survei:survei@localhost:5432/survei_v2_test"
SESSION_SECRET="ganti-dengan-string-acak-minimal-32-karakter"
HASH_SALT="ganti-dengan-string-acak"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="ganti-saat-seed-minimal-10-karakter"
APP_URL="http://localhost:5173"      # origin yang diizinkan (dev = URL Vite, produksi = URL situs)
PORT=3000
UPLOAD_DIR="backend/uploads"
TRUST_PROXY=false                    # true bila di belakang Nginx/reverse proxy
```

**Persiapan PostgreSQL (manusia):** PostgreSQL 19 dan user `survei` sudah ada di mesin ini. Buat dua database **baru** milik user `survei`:

```sql
CREATE DATABASE survei_v2      OWNER survei ENCODING 'UTF8' TEMPLATE template0;
CREATE DATABASE survei_v2_test OWNER survei ENCODING 'UTF8' TEMPLATE template0;
```

- **Jangan** memakai `survei`/`survei_test` lama: isinya tabel Prisma aplikasi lama yang masih dibutuhkan sebagai acuan (dan `reset.js` akan mengosongkan skema).
- `survei` harus menjadi **owner** database agar `reset.js` boleh `DROP SCHEMA public CASCADE; CREATE SCHEMA public;`.
- Karena tidak ada Prisma, **tidak perlu** shadow database atau hak `CREATEDB` (masalah H-17 lama hilang).

### 4.1 "Satu alamat" untuk seluruh aplikasi

Folder backend dan frontend tetap terpisah di kode. Yang dimaksud "satu alamat" adalah cara aplikasi **dijalankan**: browser hanya membuka satu domain, misalnya `https://survei.contoh.id`.

```
Browser ──► https://survei.contoh.id
              ├─ /api/*        → ditangani Express (backend)
              ├─ /uploads/*    → foto produk (Express static)
              └─ selain itu    → file hasil `vite build` (frontend/dist), fallback ke index.html
```

- **Produksi:** satu proses Node (Express) melayani API sekaligus file statis Vue.
- **Dev:** tetap dua proses (Vite `:5173`, Express `:3000`), tetapi Vite mem-proxy `/api` dan `/uploads` ke Express, sehingga browser tetap melihat satu alamat (`localhost:5173`).

**Kenapa dipilih:** cookie sesi (`rid`, `admin_session`, `preview_mode`) tetap `SameSite=Lax` tanpa CORS; cek `Origin` (CSRF) cukup membandingkan dengan `APP_URL`; `sendBeacon` dan unduhan ekspor bekerja tanpa konfigurasi tambahan; deploy cukup satu layanan.
**Alternatif (dua alamat, mis. `survei.id` + `api.survei.id`)** butuh CORS dengan `credentials`, cookie `SameSite=None; Secure`, penanganan preflight, dan CSP `connect-src` tambahan. Itu menambah risiko keamanan tanpa manfaat untuk aplikasi ini, jadi tidak dipakai.

---

## 5. Akses PostgreSQL Tanpa ORM — Aturan & Jebakan

**Konfigurasi pool (`backend/src/db/pool.js`)**

```js
import pg from 'pg';
const { Pool, types } = pg;

types.setTypeParser(1082, (v) => v); // DATE → 'YYYY-MM-DD' apa adanya (tanggalLahir tidak bergeser zona)
types.setTypeParser(1700, (v) => Number(v)); // NUMERIC → number (hanya rating; uang memakai INTEGER)
// INT8/BIGINT (oid 20) dibiarkan string: id audit/event aman di JSON. COUNT(*) di-cast `::int` di query.

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  application_name: 'survei-backend',
  options: '-c TimeZone=UTC',
});
```

| #   | Aturan / jebakan         | Penanganan                                                                                                                                                                                                                                   |
| --- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **SQL injection**        | Selalu placeholder `$1, $2, …` (`client.query(text, values)`). Dilarang menyambung string berisi input. Kolom `ORDER BY` dan arah sortir dipilih dari **daftar putih**. Diuji di integrasi (input `' OR 1=1 --`)                             |
| 2   | Transaksi                | `withTransaction(async (client) => {...})`: `pool.connect()` → `BEGIN` → `COMMIT`/`ROLLBACK` → `client.release()` di `finally`. Semua repository menerima `db` (pool atau client transaksi)                                                  |
| 3   | Deadlock / serialisasi   | `withTransaction` mengulang maks 3× untuk SQLSTATE `40P01` (deadlock) dan `40001` (serialization failure)                                                                                                                                    |
| 4   | Penguncian keranjang     | `SELECT id, saldo_awal, status FROM respondents WHERE id = $1 FOR UPDATE` di awal transaksi keranjang & checkout (sama dengan aplikasi lama)                                                                                                 |
| 5   | Event di dalam transaksi | `SAVEPOINT behavior_event_sp` / `ROLLBACK TO SAVEPOINT` / `RELEASE SAVEPOINT` (sama dengan lama)                                                                                                                                             |
| 6   | Upsert idempoten         | `INSERT ... ON CONFLICT (kunci) DO NOTHING` (seed: data yang diubah admin tidak tertimpa) atau `DO UPDATE SET ... RETURNING *` (autosave jawaban, impor)                                                                                     |
| 7   | Ambil nilai baru         | `INSERT ... RETURNING id, seq` → satu query, tanpa query lanjutan                                                                                                                                                                            |
| 8   | ID                       | `UUID DEFAULT gen_random_uuid()` (bawaan PostgreSQL 13+, pengganti cuid). `respondents.seq` = `INTEGER GENERATED ALWAYS AS IDENTITY` → `ID_Responden` `R-00042`                                                                              |
| 9   | JSONB                    | Dibaca otomatis menjadi objek/array JS. Saat menulis **selalu** `JSON.stringify(value)` lalu `$n::jsonb`, karena `pg` mengubah array JS menjadi array PostgreSQL, bukan JSON (jebakan untuk `question_order`)                                |
| 10  | Nama tabel & kolom       | **snake_case** tanpa tanda kutip (`saldo_awal`, `harga_normal`). Repository mengubah baris ke objek camelCase domain (`saldoAwal`, `hargaNormal`) lewat `mapRow`, sehingga service dan logika lama yang di-port tetap memakai nama skema PRD |
| 11  | Kata tercadang           | Tabel `orders` (bukan `order`), kolom urutan soal `sort_order`                                                                                                                                                                               |
| 12  | Pencarian                | `nama ILIKE $1 ESCAPE '\'` dengan `%`, `_`, `\` dari input di-escape dulu (helper `likePattern()`)                                                                                                                                           |
| 13  | Unique `kode` produk     | Unik **case-sensitive** seperti aplikasi lama (`P1A` ≠ `p1a`); pencocokan foto massal tetap case-insensitive (`lower(kode) = lower($1)`). Perilaku sama dengan lama                                                                          |
| 14  | Waktu                    | Semua kolom waktu `TIMESTAMPTZ`; sesi DB `TimeZone=UTC`; konversi WIB hanya lewat `lib/time.js`                                                                                                                                              |
| 15  | `updated_at`             | PostgreSQL tidak punya `ON UPDATE`: pakai trigger `set_updated_at()` (Lampiran A)                                                                                                                                                            |
| 16  | Migrasi aman             | DDL PostgreSQL ikut transaksi: `migrate.js` menjalankan tiap file dalam `BEGIN/COMMIT`, jadi migrasi yang gagal **batal seluruhnya**                                                                                                         |
| 17  | Enum                     | Tipe `CREATE TYPE ... AS ENUM`. Menambah nilai = migrasi baru `ALTER TYPE ... ADD VALUE '...'`; nilai baru belum boleh dipakai di transaksi yang sama                                                                                        |
| 18  | Validasi di DB           | `CHECK` constraint sebagai lapis kedua: Likert 1–6, harga > 0, saldo tidak negatif, rasio 0–100                                                                                                                                              |
| 19  | Ekspor besar             | Ambil data per _batch_ (keyset: `WHERE seq > $1 ORDER BY seq LIMIT 500`) lalu tulis ke ExcelJS streaming                                                                                                                                     |
| 20  | Backup                   | README: `pg_dump -Fc -d survei_v2 -f backup.dump`, pulihkan dengan `pg_restore -d survei_v2 backup.dump`                                                                                                                                     |

Skema lengkap ada di **Lampiran A**.

---

## 6. Pemetaan Fitur Lama → Baru (Daftar Paritas)

### 6.1 API (path dan kontrak **identik**)

| Endpoint                                                                                                           | Guard                                                                      | Router baru                       |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- | --------------------------------- |
| `GET /api/health`                                                                                                  | —                                                                          | `health.routes.js`                |
| `POST /api/respondents` (RL 10/mnt/IP; 403 `SURVEY_CLOSED` kecuali pratinjau)                                      | Origin                                                                     | `respondent.routes.js`            |
| `POST /api/respondents/resume` (RL 5/mnt/IP; 404 `INVALID_CODE`)                                                   | Origin                                                                     | `respondent.routes.js`            |
| `GET /api/me` (profil, status, `nextRoute`, progres)                                                               | sesi `rid`                                                                 | `respondent.routes.js`            |
| `GET /api/survey/questions` · `PUT /api/survey/answers/:questionId` · `POST /api/survey/submit`                    | `SURVEYING`                                                                | `survey.routes.js`                |
| `GET /api/shop/catalog` · `GET /api/shop/cart` · `PUT /api/shop/cart/items/:productId` · `POST /api/shop/checkout` | `SHOPPING` (checkout ulang saat `COMPLETED` mengembalikan order yang sama) | `shop.routes.js`                  |
| `GET /api/shop/receipt`                                                                                            | `COMPLETED`                                                                | `shop.routes.js`                  |
| `POST /api/events` (maks 50/batch; RL; status tak sesuai → 200 diabaikan)                                          | sesi `rid`                                                                 | `events.routes.js`                |
| `POST /api/preview/stop`                                                                                           | Origin                                                                     | `preview.routes.js`               |
| `POST /api/admin/auth/login` · `logout` · `change-password`                                                        | RL login; lockout 5×/15 mnt                                                | `admin/auth.routes.js`            |
| `GET/PUT /api/admin/settings` (+audit)                                                                             | admin                                                                      | `admin/settings.routes.js`        |
| `GET /api/admin/stats`                                                                                             | admin                                                                      | `admin/stats.routes.js`           |
| `GET/POST /api/admin/questions`, `PUT/DELETE /questions/:id`, `POST /questions/reorder`                            | admin                                                                      | `admin/questions.routes.js`       |
| `GET /questions/import/template`, `POST /questions/import/preview`, `POST /questions/import/commit`                | admin + RL                                                                 | `admin/question-import.routes.js` |
| `GET/POST /api/admin/products`, `GET/PUT/DELETE /products/:id`, `POST /products/:id/photo`                         | admin                                                                      | `admin/products.routes.js`        |
| `GET /products/import/template`, `POST /products/import/preview`, `POST /products/import/commit`                   | admin + RL                                                                 | `admin/product-import.routes.js`  |
| `POST /products/photos/preview`, `POST /products/photos/commit`, `GET /products/photos/file`                       | admin + RL                                                                 | `admin/product-photos.routes.js`  |
| `GET /api/admin/respondents`, `GET /respondents/:id`                                                               | admin                                                                      | `admin/respondents.routes.js`     |
| `GET /api/admin/export?scope=&format=&sheet=` (RL 5/mnt)                                                           | admin                                                                      | `admin/export.routes.js`          |
| `POST /api/admin/danger/purge-respondents` (`HAPUS` + password)                                                    | admin                                                                      | `admin/danger.routes.js`          |
| `POST /api/admin/preview/start`, `GET /preview/respondents`, `POST /preview/purge`                                 | admin                                                                      | `admin/preview.routes.js`         |

Semua `/api/admin/**` kecuali `auth/login` → **401** tanpa sesi. Semua mutasi → cek `Origin`. Format error: `{ "error": { "code", "message", "details" } }`.

### 6.2 Halaman (URL **identik**)

| URL                                                                 | Halaman Vue                                                                                       |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `/`, `/mulai`, `/lanjutkan`, `/ditutup`                             | `LandingPage`, `StartPage`, `ResumePage`, `ClosedPage`                                            |
| `/survei`, `/belanja`, `/selesai`                                   | `SurveyPage`, `ShopPage`, `DonePage` (di `RespondentLayout`; status salah → redirect `nextRoute`) |
| `/admin/login`, `/admin`, `/admin/pengaturan`, `/admin/akun`        | `LoginPage`, `DashboardPage`, `SettingsPage`, `AccountPage`                                       |
| `/admin/soal`, `/admin/soal/impor`                                  | `QuestionsPage`, `QuestionImportPage`                                                             |
| `/admin/produk`, `/admin/produk/impor`, `/admin/produk/foto-massal` | `ProductsPage`, `ProductImportPage`, `ProductPhotoBulkPage`                                       |
| `/admin/responden`, `/admin/responden/:id`                          | `RespondentsPage`, `RespondentDetailPage`                                                         |
| `/admin/pratinjau`                                                  | `PreviewPage`                                                                                     |

### 6.3 Modul lama yang di-port

| Lama                                                                                                                   | Baru                                                        | Perubahan                                                           |
| ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------- |
| `src/lib/money.ts`, `src/lib/validators/*`                                                                             | `shared/src/`                                               | hapus anotasi tipe                                                  |
| `age`, `prng`, `time`, `catalog/`, `product-snapshot`, `excel/*`, `storage/*`                                          | `backend/src/lib/`                                          | hapus anotasi tipe; logika tetap                                    |
| `cart.ts`, `order.ts`, `behavior.ts`, `audit.ts`, `preview*.ts`, logika di `src/app/api/**/route.ts`                   | `services/` + `repositories/`                               | setiap panggilan `prisma.x.y()` diganti fungsi repository ber-SQL   |
| `seed/*`                                                                                                               | `backend/db/seed*.js`                                       | `upsert` → `INSERT ... ON CONFLICT DO NOTHING`                      |
| `auth.ts`, `session.ts`, `respondent-auth.ts`, `admin-guard.ts`, `rate-limit.ts`, `env.ts`, `api-error.ts`, `proxy.ts` | `lib/` + `middleware/`                                      | cookie lewat `req.cookies` / `res.cookie`                           |
| `src/lib/events/*`, `use-behavior-log.ts`                                                                              | `frontend/src/lib/events/`, `composables/useBehaviorLog.js` | hook React → composable                                             |
| `src/components/**`, `src/app/**/page.tsx`                                                                             | `frontend/src/components                                    | pages/**/*.vue`                                                     | ditulis ulang di Vue; kelas Tailwind dipertahankan |
| `src/components/ui/button.tsx` (shadcn)                                                                                | `components/ui/button/` (shadcn-vue)                        | varian CVA lama (termasuk `neon` admin) disalin ke `buttonVariants` |
| `src/app/globals.css`                                                                                                  | `styles/base.css` + `styles/admin-retrowave.css`            |                                                                     |
| `src/tests/**`                                                                                                         | `backend/src/tests/**`                                      | `NextRequest` → Supertest ke `createApp()`                          |
| `e2e/**`                                                                                                               | `e2e/**`                                                    | `.ts` → `.js`; selector dan asersi dipertahankan                    |

### 6.4 Komponen UI — syarat aksesibilitas

| Komponen                                            | Cara                                                                                                                                     |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `ConfirmDialog`, `QuickViewModal`, `CheckoutDialog` | shadcn-vue `Dialog` / `AlertDialog` (Reka UI): fokus terkunci, `Esc` menutup, fokus kembali ke pemicu                                    |
| Keranjang HP / desktop                              | shadcn-vue `Sheet` (`side="bottom"` di HP, `side="right"` di desktop)                                                                    |
| `LikertPills`                                       | Reka UI `RadioGroupRoot` / `RadioGroupItem` (radiogroup + navigasi panah bawaan) + penanganan tombol 1–6 sendiri                         |
| Toast                                               | `vue-sonner` (`<Toaster />` sekali di `App.vue`)                                                                                         |
| Switch pengaturan                                   | shadcn-vue `Switch`                                                                                                                      |
| `DataTable`                                         | shadcn-vue `Table` + header sortir `aria-sort`, pagination server                                                                        |
| `AdminSidebar` / `AdminMenuSheet`                   | `<nav aria-label>`, `aria-current="page"`, sheet HP: `role=dialog`, latar `inert`, tutup dengan `Esc`/ketuk latar/tarik                                                   |
| Semua                                               | fokus terlihat (`focus-visible:ring`), target sentuh ≥ 44 px (pill ≥ 48 px), animasi 150–300 ms dengan `motion-safe:` / `motion-reduce:` |

---

## 7. Milestone Pengerjaan

> Kerjakan berurutan. Gerbang tiap milestone: `pnpm lint && pnpm test` hijau, ditambah `pnpm test:e2e` mulai R4. Setiap tugas UI diverifikasi pada **360 px dan 1280 px**. Catat keputusan di `docs/DECISIONS.md`.

### R0 — Fondasi monorepo

- Repo baru, `pnpm-workspace.yaml`, semua paket `"type": "module"`, ESLint flat (JS + Vue), Prettier, `.gitignore` (`.env`, `backend/uploads/*`, `frontend/dist`, `node_modules`, ekspor).
- Skeleton `shared`, `backend` (`createApp()` + `server.js`), `frontend` (Vite + Vue + Router + Pinia + Tailwind).
- Pasang dependensi §3, skrip §4, proxy Vite, penyajian `frontend/dist` + fallback SPA di Express (§4.1).
- `PRD.md` → **v1.6**: §4 (stack), §8.1 (skema SQL = Lampiran A), §14 (struktur) diganti; perilaku lain tidak disentuh. `AGENTS.md`: stack, perintah, gerbang tanpa `typecheck`, aturan "SQL hanya di repositories".
- **DoD:** `pnpm dev` jalan; `localhost:5173` tampil; `GET /api/health` → `ok` lewat proxy; backend terhubung ke `survei_v2` (bukan DB lama); lint/test hijau.

### R1 — Skema PostgreSQL, migrasi, seed

- `001_init.sql` (Lampiran A), `migrate.js` (tabel `schema_migrations`, tiap file dalam transaksi, berhenti di error pertama), `reset.js` (dengan guard; `DROP SCHEMA public CASCADE` lalu migrasi ulang).
- `pool.js`, `transaction.js` (+ retry), `ids.js`, repository dasar.
- Seed idempoten: admin dari env (bcrypt cost 12, `must_change_password = true`, gagal jelas bila env kosong/password < 10), setting §15.1, 10 soal §15.2, 30 produk §15.3. `seed-demo.js` dengan guard `NODE_ENV`, `--yes`, nama DB.
- Setup tes: `DATABASE_URL_TEST` wajib & berbeda, `global-setup` menjalankan reset + migrasi DB tes, `fileParallelism: false`.
- **Tes:** seed 2× tanpa duplikat; `withTransaction` rollback saat error; retry deadlock (simulasi); migrasi gagal di tengah tidak meninggalkan tabel setengah jadi; mapping snake_case→camelCase, JSONB array, DATE, NUMERIC, BIGINT; `seq` bertambah; trigger `updated_at`.
- **DoD:** `pnpm db:migrate` dan `pnpm db:seed` (2×) sukses: 10 soal, 30 produk, password ter-hash.

### R2 — Inti backend & autentikasi admin

- Middleware: `request-id`, `pino-http` (redaksi `nama`, `tanggalLahir`, cookie, password), `helmet` (CSP ketat; `img-src 'self' https: data: blob:`), `cookie-parser`, `express.json({ limit: '100kb' })`, `origin-check`, `error-handler`, 404 JSON untuk `/api`.
- Validasi env Zod saat startup (SESSION_SECRET ≥ 32 dan bukan placeholder).
- Auth: jose HS256 (issuer `survei-admin`, 8 jam), cookie `admin_session`, rate limit login, lockout 5×/15 menit, `requireAdmin`.
- Endpoint: auth, settings (+AuditLog nilai lama→baru), stats (tanpa `isPreview`).
- **Tes:** 401 untuk **setiap** route admin (loop daftar route), lockout, rate limit, Origin salah → 403, audit setting, SQL injection di parameter pencarian.

### R3 — Fondasi frontend & kerangka admin

- Token tema responden (terang, Plus Jakarta Sans) dan `.theme-retrowave` (Bebas Neue + Poppins, warna lolos AA dari DECISIONS 2026-12-07) di file terpisah; CSS & font admin hanya di-import `AdminLayout` (route lazy → chunk terpisah).
- `api/http.js`: `fetch` + `credentials: 'same-origin'`, error standar → `ApiError(code)`.
- Inisialisasi shadcn-vue (JS) + komponen §3, `<Toaster />` vue-sonner, komponen `common/`, state loading/kosong/error.
- Admin: `LoginPage`, `AdminLayout` (sidebar ≥ 768 px bisa diciutkan 240↔64 px, preferensi di cookie `admin_sidebar`; bottom nav melayang di HP dengan popup sub-menu; tombol Keluar), `DashboardPage`, `SettingsPage`, `AccountPage` (ganti password, tidak dipaksakan sejak 2026-12-10).
- **DoD:** e2e login, ubah setting, ganti password, navigasi 360 & 1280; axe tanpa pelanggaran kontras.

### R4 — Registrasi & sesi responden

- Backend: `POST /respondents` (transaksi; usia dari tanggal server Asia/Jakarta; token 32 byte → SHA-256; cookie `rid` HttpOnly/SameSite=Lax/Secure prod/14 hari; kode lanjut 8 karakter tanpa `0 O 1 I`; `ipHash`/`uaHash` + `dupFlag` kecuali pratinjau), `POST /respondents/resume`, `GET /me` (`nextRoute`), `requireRespondent([...status])`.
- Frontend: `LandingPage`, `StartPage` (validasi real-time, tombol aktif hanya bila valid, field kosong → border merah + fokus, draft `localStorage` tanpa token), `ResumePage`, `ClosedPage`, guard status, `ResumeCodeBadge`, `useBeforeUnload`.
- **Tes:** unit `age.js` (ulang tahun hari ini/besok), registrasi, `SURVEY_CLOSED`, resume + rate limit, deteksi duplikat; e2e field kosong, draft saat refresh, resume.

### R5 — Survei Likert + admin soal

- Backend: CRUD soal (versi baru bila berjawaban & teks berubah, soft delete, reorder, label, reverse, attention check), `GET /survey/questions` (acak ber-seed disimpan di `questionOrder`, attention check tidak di awal/akhir, freeze sesuai DECISIONS 2026-12-06), `PUT /survey/answers/:id` idempoten (`ON CONFLICT (respondent_id, question_id) DO UPDATE`) + snapshot teks, `POST /survey/submit` (422 `INCOMPLETE_SURVEY` + `missingQuestionIds`; sukses → `SHOPPING`, snapshot `saldoAwal`, `attentionPassed`, event `STAGE_*`).
- Frontend `SurveyPage`: kartu bertumpuk, `LikertPills`, centang terjawab, progress sticky "Soal X dari N", autosave optimistic + retry 3×, "Tersimpan ✓", auto-advance 350 ms (mati bila reduced-motion), submit gagal → toast + scroll + sorot 1,5 dtk + tanda merah.
- Admin `QuestionsPage`: tabel, form, DnD HTML5 + tombol naik/turun, peringatan bila ada responden aktif.
- **DoD:** sesuai DoD M4 PRD.

### R6 — Produk, impor, foto

- Backend: CRUD produk (soft delete, diskon < normal, rating 0–5 satu desimal), daftar dengan cari/filter/pagination + ringkasan komposisi, upload foto (multer 2 MB, magic bytes, nama acak, sharp ≤ 1200 px, `/uploads` hanya menyajikan gambar), impor produk & soal (template + sheet "Petunjuk", preview tanpa simpan + `importToken`, commit satu transaksi `all|validOnly`, batas 5 MB / 2.000 baris produk / 500 baris soal, sheet pertama, sel dibaca sebagai data), peringatan `foto_url` eksternal, foto massal (≤ 100 file, nama file = `kode_produk` case-insensitive, 4 kelompok pratinjau, opsi timpa default mati, commit atomik + bersihkan file yatim, cleanup temp TTL 1 jam, audit).
- Frontend: `ProductsPage`, `ProductImportPage`, `QuestionImportPage`, `ProductPhotoBulkPage`.
- **DoD:** sesuai DoD M5 PRD.

### R7 — Simulasi belanja

- Backend: algoritma katalog §10 (murni, `mulberry32`); `GET /shop/catalog` (generate sekali dalam transaksi, simpan `product_displays` + snapshot; respons tanpa `kriteria`/penanda dominan); `PUT /shop/cart/items/:productId` (transaksi + `FOR UPDATE`, harga `hargaDiskon ?? hargaNormal` dari server, 422 `INSUFFICIENT_BALANCE`/`QTY_EXCEEDS_LIMIT`/`PRODUCT_NOT_IN_CATALOG`, penolakan saldo tetap mencatat event); checkout idempoten & atomik (snapshot `order_items`, BR-10, `COMPLETED`); receipt.
- Frontend `ShopPage`: `WalletHeader` (count-up, `aria-live`), grid 2 kolom HP / 3–4 desktop, `ProductCard` (harga coret, `-30%`, `★ 4.8`, `1,2rb+ terjual`, `loading="lazy"`, placeholder), `QuickViewModal` (deskripsi hanya bila ada), keranjang panel/bottom sheet, optimistic + rollback, toast saldo kurang, chip kategori, `CheckoutDialog`. `DonePage` struk.
- **Tes:** properti §10 poin 6, BR-10, 422 untuk qty/produk berlebih, **dua request paralel tidak menembus saldo**, checkout dua kali = satu order, `COMPLETED` tidak bisa mengubah keranjang/jawaban.
- **DoD:** sesuai DoD M6 PRD.

### R8 — Behavior log

- Backend: `POST /events` (Zod strict, maks 50, enum, tipe server-only diabaikan, `productId` harus di katalog, `durationMs` 0..1.800.000, `meta` primitif ≤ 1 KB + denylist kunci PII, RL per responden + IP). Event server dicatat dalam transaksi aksi dengan SAVEPOINT; gagal mencatat tidak menggagalkan aksi. Urutan analisis: `serverTs`, lalu `id`.
- Frontend: antrean + batch (20 event / ≤ 5 dtk), `sendBeacon` (Blob `application/json`) saat `visibilitychange`/`pagehide`, retry 3×, finalizer `PRODUCT_VIEW_CLOSE`.
- **DoD:** sesuai DoD M7 PRD.

### R9 — Responden admin & ekspor

- Backend: daftar responden (filter status/gender/tanggal, cari nama, sortir daftar putih, pagination, tanpa pratinjau), detail (jawaban, katalog, keranjang/order, timeline), ekspor 8 sheet persis §11 via `ExcelJS.stream.xlsx.WorkbookWriter` di-pipe ke `res` dengan query batch, CSV per sheet, sanitasi formula injection terpusat, nilai uang dari snapshot, purge (`HAPUS` + password + audit).
- Frontend: `RespondentsPage`, `RespondentDetailPage`, tombol ekspor di dashboard, zona bahaya di pengaturan.
- **Tes:** escaper; ekspor dengan `seed-demo` (nama berawalan `= + - @ tab CR`); e2e unduh + verifikasi 8 sheet.

### R10 — Pratinjau responden

- Backend: `POST /admin/preview/start` (cookie `preview_mode` HttpOnly 2 jam), aktif hanya bila `preview_mode` **dan** sesi admin valid, registrasi boleh walau survei ditutup, `is_preview = true`, satu klausa `REAL_RESPONDENT` (`is_preview = false`) dipakai di stats/daftar/ekspor/hitungan responden aktif/jumlah jawaban/deteksi duplikat, `POST /preview/stop`, `GET /admin/preview/respondents`, `POST /admin/preview/purge` (`HAPUS`, audit).
- Frontend: `PreviewPage`, `PreviewPill` di tepi kiri (strip 14 px di bawah 1024 px, tidak menutupi kontrol).
- **DoD:** FR-A-50 s.d. FR-A-54; data pratinjau tidak muncul di ekspor.

### R11 — Hardening, paritas, rilis

- Rate limit menyeluruh, header keamanan final, axe di semua halaman, Lighthouse mobile responden (Performance ≥ 85, Accessibility ≥ 90), reduced-motion di semua animasi.
- **Uji paritas:** port seluruh e2e lama (`survey`, `shopping`, `behavior-log`, `export`, `import`, `preview`, `responsive`, `theme`, `admin-sidebar`) dan semuanya lulus tanpa melonggarkan asersi. Bandingkan ekspor aplikasi lama vs baru untuk data demo yang sama (nama sheet, header, nilai).
- README: setup PostgreSQL, env, perintah, backup `pg_dump`/`pg_restore`, deploy (`pnpm build && pnpm start`, contoh Nginx sebagai reverse proxy + `TRUST_PROXY=true`).
- **DoD:** seluruh Checklist Penerimaan PRD §17.2 tercentang.

---

## 8. Strategi Pengujian

| Tingkat       | Lokasi                                                                        | Cakupan                                                                                                                                                                                                         |
| ------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit          | `shared/**/*.test.js`, `backend/src/tests/unit`                               | age, money, format, PRNG, algoritma katalog, BR-10, validator Zod, validator baris impor, escaper, mapping baris DB                                                                                             |
| Integrasi API | `backend/src/tests/integration` (Supertest → `createApp()`, DB `survei_test`) | guard status, registrasi, autosave, `INCOMPLETE_SURVEY`, saldo/qty/katalog, checkout idempoten, konkurensi keranjang, 401 admin semua route, rate limit, Origin, SQL injection, impor, ekspor, purge, pratinjau |
| Komponen      | `frontend/src/**/*.test.js`                                                   | LikertPills (radiogroup & keyboard), CheckoutDialog (fokus & Esc), rollback keranjang, antrean event                                                                                                            |
| E2E           | `e2e/`                                                                        | jalur penuh pria & wanita (360 & 1280), refresh tiap tahap, resume, soal terlewat, saldo kurang, ekspor 8 sheet, impor dengan error, pratinjau, kontras tema                                                    |

Port tes lama lebih dulu di tiap milestone, lalu tulis kode sampai lulus. Tes deterministik (seed tetap, jam bisa diatur), limiter direset antar tes.

---

## 9. Risiko Khusus Migrasi

| Risiko                                                          | Mitigasi                                                                                       |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Perilaku berbeda halus dari aplikasi lama                       | Port tes lama lebih dulu; uji paritas ekspor di R11                                            |
| Tanpa TypeScript → salah bentuk data tidak ketahuan             | Zod di semua batas, `mapRow` di repository, ESLint ketat, cakupan tes integrasi                |
| SQL injection karena SQL ditulis manual                         | Placeholder wajib, daftar putih sortir, SQL hanya di `repositories/`, tes injeksi              |
| Lupa transaksi / koneksi bocor                                  | Hanya lewat `withTransaction` (release di `finally`); tes pool tidak habis setelah 100 request |
| Deadlock saat keranjang paralel                                 | Retry `40P01` di `withTransaction`; tes konkurensi                                             |
| Array JS tersimpan sebagai array PostgreSQL, bukan JSONB        | Selalu `JSON.stringify` + `::jsonb`; tes `question_order`                                      |
| Komponen shadcn-vue diubah dan kehilangan atribut aksesibilitas | Ubah hanya kelas/varian, bukan struktur Reka UI; tes komponen; axe di e2e                      |
| SPA berkedip sebelum guard selesai                              | `beforeEach` menunggu `/api/me` (cache Vue Query), tampilkan skeleton                          |
| Tema admin bocor ke responden                                   | CSS & font admin hanya di chunk admin; e2e memeriksa font/warna halaman responden              |
| Data aplikasi lama tertimpa                                     | DB baru `survei_v2`; `reset.js` menolak nama DB lain                                           |

---

## 10. Prompt Awal untuk Sesi Baru

> Baca `AGENTS.md`, `PRD.md` (v1.6), dan `docs/PLAN-REBUILD-EXPRESS-VUE-POSTGRES.md` sepenuhnya. Stack: JavaScript (tanpa TypeScript), Express 5, Vue 3 + Vite + Vue Router + Pinia + TanStack Vue Query + Tailwind 3.4 + shadcn-vue (Reka UI, mode JS) + vue-sonner + lucide-vue-next, PostgreSQL dengan `pg` (tanpa ORM; SQL hanya di `repositories/`; database `survei_v2`). Repo lama di `d:\survei` adalah implementasi acuan: port logika dan tesnya, jangan mengubah perilaku. Kerjakan milestone R0 sampai R11 berurutan. Di akhir tiap milestone jalankan `pnpm lint && pnpm test` (ditambah `pnpm test:e2e` mulai R4), laporkan hasilnya, catat keputusan di `docs/DECISIONS.md`, lalu lanjut. Jangan menambah fitur di luar PRD.

---

## Lampiran A — Skema PostgreSQL (`backend/db/migrations/001_init.sql`)

Seluruh file dijalankan `migrate.js` di dalam satu transaksi. Nama tabel & kolom snake_case; repository memetakan ke camelCase domain (`saldo_awal` → `saldoAwal`).

```sql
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

-- schema_migrations dibuat oleh migrate.js sebelum file ini dijalankan:
-- CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now());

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
  seq               INTEGER GENERATED ALWAYS AS IDENTITY UNIQUE,  -- ID_Responden = 'R-' || lpad(seq::text, 5, '0')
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
CREATE INDEX idx_product_gender ON products (gender_tag, is_active);
CREATE INDEX idx_product_grup   ON products (grup);
CREATE INDEX idx_product_kode_lower ON products (lower(kode));   -- pencocokan foto massal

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
  respondent_id    UUID NOT NULL UNIQUE REFERENCES respondents(id) ON DELETE CASCADE,  -- BR-05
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
```

Catatan skema:

- `ON DELETE CASCADE` dari `respondents` membuat purge data uji coba/pratinjau cukup satu `DELETE FROM respondents WHERE ...` di dalam transaksi.
- `answers.question_id` tanpa cascade: soal tidak pernah dihapus permanen (soft delete).
- `product_displays.product_id`, `cart_items.product_id`, `order_items.product_id` tanpa FK ke `products` (sama dengan skema lama): produk hanya di-soft-delete, data historis memakai snapshot.
- Menambah kriteria baru = migrasi baru `ALTER TYPE product_criteria ADD VALUE '...'` + update `shared/constants.js` + template impor.
