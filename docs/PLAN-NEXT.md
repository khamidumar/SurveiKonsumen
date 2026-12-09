# Rencana lanjutan v2: R10 pratinjau, data diri tanpa gender + PayLater, instrumen 60 soal, soal per halaman

## Context

Pemilik mengirim instrumen asli (PDF, 60 soal: 40 Likert 1–6, 20 pilihan ganda A–F, 6 bagian A–F, kode `V01_1`…`V20_3`) dan beberapa perubahan:

- **Gender dihapus total** dari registrasi dan skema (dipilih pemilik: drop kolom). Katalog belanja **sama untuk semua**: semua produk aktif (produk kemungkinan komponen motor). Rasio 70:30, `dominantRatio`, `catalogSize`, `is_dominant`, `gender_tag` hilang.
- Pengganti gender: **pertanyaan PayLater** (dropdown, 6 opsi). Pendapatan per bulan (rencana lama) tetap dipakai.
- **Pagination survei: per bagian + batas N** (admin pilih N 5/10/15; bagian lebih panjang dipecah). Admin bisa beralih ke mode "N per halaman saja".
- Soal **pilihan ganda** (pilih satu); opsi "lain" (F) memunculkan **kolom teks wajib** (maks 200).
- **Pasang skill anti-slop** dan pakai untuk setiap tugas UI/UX.
- **Jalankan R10 pratinjau** sekarang.

Status repo: R0–R8 di-commit (b69d699). R9 selesai, gerbang hijau, **belum di-commit**. Rencana lama ada di `C:\Users\LENOVO\.claude\plans\imperative-petting-newell-of-4232ad7f-abb3-4530-b4db-8a37420a86f9.md`; rencana ini menggantikannya (langkah 6 "jenis soal" kini tidak ditunda lagi).

Tiap langkah: perbarui `PRD.md` (naik ke v1.7, v1.8, … dengan changelog) + `docs/DECISIONS.md`, migrasi **baru** (jangan edit `001_init.sql`), tes unit/integrasi + e2e @360 & @1280, gerbang `pnpm lint && pnpm test && pnpm test:e2e` hijau, laporan singkat. Commit hanya bila diminta (langkah 0 adalah permintaan eksplisit untuk commit R9).

## Urutan kerja

### 0. Gerbang + commit R9 + simpan rencana

- Jalankan `pnpm lint && pnpm test && pnpm test:e2e`. Bila hijau: salin rencana ini ke `docs/PLAN-NEXT.md`, commit `feat: data responden, ekspor 8 sheet, seed demo, hapus data uji coba (R9)`. Bila merah: berhenti dan laporkan.

### 0b. Skill anti-slop

- `git clone --depth 1 https://github.com/miqdadbadjuber/anti-slop` ke folder kosong di scratchpad (tanpa `npx`, tanpa plugin/MCP launcher, tanpa menjalankan skrip).
- Baca semua `SKILL.md` + berkas markdown rujukannya, lalu salin **hanya berkas markdown** folder `skills/antislop*` (7 skill: `antislop`, `-ui`, `-copywriting`, `-human`, `-layoutmobile`, `-code`, `-pixel`) ke `d:\konsumen\.claude\skills\`. Helper Python di `-human`/`-pixel` tidak disalin (catat).
- Tambah aturan di `AGENTS.md` §5 UI/UX: "Setiap tugas UI/UX wajib memuat skill `antislop` (+ `antislop-ui`, `antislop-layoutmobile`) sebelum menulis komponen." Arah desain = token tema yang ada (admin RetroWave, responden terang), dicatat agar tidak memicu label "draft without direction" (R-37).
- DECISIONS: sumber, lisensi MIT, berkas yang tidak disalin dan alasannya.

### 1. R10 Pratinjau responden (FR-A-50…54)

Sudah ada: kolom `is_preview` + indeks, `REAL_RESPONDENT` di semua query, registrasi pratinjau saat survei tutup (`respondent.service.js:29-48`), `req.preview` dibaca di `respondent.controller.js:5-8` dan `public.routes.js:14`, `purgeRespondents(db,{onlyPreview})` di `admin-respondent.repo.js:116`, validator `shared/src/validators/admin-preview.js`, menu `nav-items.js:26`, badge di `RespondentDetailPage.vue`.
Yang dibuat:

- **Middleware** `backend/src/middleware/preview.js`: `req.preview = true` hanya bila cookie `preview_mode` **dan** sesi admin valid (pakai `getAdminSession` seperti `middleware/require-admin.js`). Dipasang sebelum router publik/responden di `routes/index.js`.
- `routes/preview.routes.js`: `POST /api/preview/stop` (cek Origin, hapus `preview_mode` + `rid` lewat `lib/cookies.js`), sengaja di luar `/api/admin`.
- `routes/admin/preview.routes.js` + `controllers/admin/preview.controller.js` + `services/preview.service.js` + query daftar di `admin-respondent.repo.js`:
  - `POST /api/admin/preview/start` → cookie `preview_mode` (HttpOnly, SameSite=Lax, Secure produksi, 2 jam), hapus `rid`.
  - `GET /api/admin/preview/respondents` (hanya `is_preview = true`).
  - `POST /api/admin/preview/purge` (`purgePreviewSchema`, `withTransaction`, audit `ADMIN_PURGE_PREVIEW`).
- Frontend: `api/admin/preview.js`, `stopPreview` di `api/respondent.js`, `pages/admin/PreviewPage.vue` (mulai, daftar + tautan detail, hapus data pratinjau; tiga keadaan loading/kosong/error) menggantikan `Placeholder` di `router/index.js:25`, `components/respondent/PreviewPill.vue` (tab kiri; strip 14 px < 1024 px) dipasang di `RespondentLayout.vue` dan `StartPage.vue`.
- Tes: `admin-guard.test.js` (401 tiga route baru), integrasi `preview.test.js` (cookie pratinjau saja tanpa sesi admin = tidak berlaku; daftar saat survei tutup; tidak muncul di daftar/ekspor/statistik/dupFlag; stop menghapus cookie; purge hanya pratinjau + audit), e2e `e2e/preview.spec.js` @360/@1280 (alur mulai → survei → belanja → selesai, pill tidak menutupi kontrol, keluar kembali ke `/admin/pratinjau`).

### 2. Data diri v2 + katalog sama untuk semua (migrasi `002_registration_v2_catalog_uniform.sql`)

- **Skema**: `ALTER TABLE respondents DROP COLUMN gender`, `products DROP COLUMN gender_tag` (+ `idx_product_gender`), `order_items DROP COLUMN gender_tag`, `product_displays DROP COLUMN is_dominant`, `settings DROP COLUMN dominant_ratio, DROP COLUMN catalog_size`, `DROP TYPE gender, gender_tag`. Tambah `respondents.pendapatan TEXT NULL CHECK (…6 kode…)` dan `respondents.paylater TEXT NULL CHECK (…6 kode…)` (nullable agar data lama sah; wajib di validator). Snapshot JSONB lama yang memuat `genderTag` dibiarkan (data historis).
  - Penyimpangan dari AGENTS §4.8 (data gender lama hilang permanen) atas keputusan eksplisit pemilik; dicatat di DECISIONS. AGENTS §1 "Inti penelitian" diperbarui (tanpa 70:30).
- **Konstanta** `shared/src/constants.js`: hapus `GENDER_VALUES`, `GENDER_TAG_VALUES`; tambah `INCOME_RANGE_VALUES/LABEL` (`LT_1JT`, `1_3JT`, `3_5JT`, `5_7JT`, `7_10JT`, `GTE_10JT`; label "< Rp1 juta" … "≥ Rp10 juta") dan `PAYLATER_VALUES/LABEL` (`AKTIF_SERING`, `SESEKALI`, `PERNAH_BERHENTI`, `BELUM_TERTARIK`, `BELUM_TIDAK_TERTARIK`, `TIDAK_TAHU`; label = teks A–F dari pemilik).
- **Registrasi**: `validators/respondent.js` (ganti `gender` dengan `pendapatan`, `paylater`), `respondent.service.js`/`respondent.repo.js`, redaksi log `*.pendapatan`/`*.paylater` di `middleware/logger.js`. UI `StartPage.vue`: urutan nama → tanggal lahir → pendapatan (`<select>`, label "Pendapatan / uang saku per bulan") → PayLater (`<select>`, label pertanyaan lengkap). Opsi awal kosong "Pilih…", error + fokus seperti field lain. Pecah form ke `components/respondent/RegistrationForm.vue` bila > 300 baris. Draft `registration-draft.js` naik ke kunci `v2` (draft v1 diabaikan). Teks `LandingPage.vue:37` diperbarui.
- **Katalog** `backend/src/lib/catalog/index.js`: `buildCatalog({ seed, randomizeCatalogOrder, products })` = semua produk aktif, urutan lewat `orderForDisplay` yang ada (acak per responden bila setting aktif, aturan grup tidak bersebelahan tetap). Hapus `computeQuotas`, `isDominantForGender`, pool. Snapshot tetap dibekukan di `product_displays` (FR-B-01). `shop.service.js:44-51`, `shop.repo.js`, `checkout.service.js:22`, `lib/cart.js:64` disesuaikan.
- **Admin**: hapus tag gender dari form/filter/tabel/ringkasan produk (`product-form.js`, `ProductForm.vue`, `ProductFilters.vue`, `ProductTable.vue`, `ProductsPage.vue`), template + validator impor produk (`tag_gender` dihapus; bila file lama masih memuat kolom itu, kolom diabaikan dan pratinjau impor menampilkan peringatan), `SettingsPage.vue` + `admin-settings.js` + `setting.repo.js` (tanpa rasio & ukuran katalog), filter/kolom gender responden (`respondent-filter.js`, `RespondentFilters/Table/Summary.vue`) diganti kolom pendapatan & PayLater di Summary.
- **Ekspor** `export-sheets.js`/`export.repo.js`: `Data_Responden` hapus `Gender`, tambah `Pendapatan_Per_Bulan`, `PayLater` (label); hapus `Tag_Gender`, `Dominan`, `Produk_Dominan_Untuk_Responden`. BR-10 (kriteria/kategori dominan pesanan) tetap.
- **Seed**: `seed-data.js` dan `seed-demo-data.js`/`seed-demo.js` tanpa gender; demo variasikan pendapatan & PayLater.
- **PRD**: §1.2, §3, §5.2, §5.3, §6.3, §6.5, §6.6, §7 BR-09 (hapus), §8, §9.1, §10 (ditulis ulang: katalog seragam deterministik), §11, §12.2, §15, §17, Lampiran A.
- **Tes**: tulis ulang `catalog.test.js` (semua produk aktif muncul tepat sekali, deterministik per seed, urutan sesuai setting), `shop-api.test.js` (hapus uji 7/3, 6/4), validator registrasi (kosong/nilai asing ditolak, 6 kode diterima), integrasi registrasi 400 tanpa pendapatan/paylater dan dengan `gender` (strict), ekspor kolom baru, CHECK constraint, draft v2, helper `tests/helpers/*` dan `e2e/helpers/respondent.js`. E2E: `registration.spec.js` (dropdown, error + fokus, draft pulih setelah refresh) dan `shopping.spec.js` (satu jalur, bukan pria/wanita) @360/@1280.

### 3. Siap jaringan kantor (migrasi `003_respondent_device.sql`)

Tidak berubah dari rencana lama: cookie `sv_device` (16 byte CSPRNG, HttpOnly, 1 tahun, Zod hex 32), `respondents.device_hash` + indeks, `dupFlag` per perangkat (pratinjau dikecualikan), rate limit berlapis (per perangkat: registrasi 10/menit, resume 5/menit; per IP lewat env `RATE_LIMIT_*_PER_IP`: 300/60/5.000), `PG_POOL_MAX` + `connectionTimeoutMillis` di `db/pool.js`, `Cache-Control: public, max-age=31536000, immutable` untuk `/uploads`, `.env.example`. Tes sesuai rencana lama (30 registrasi 1 IP beda perangkat → 201; ke-11 perangkat sama → 429; dupFlag perangkat sama; cookie rusak diganti).

### 4. Instrumen: jenis soal, bagian, soal per halaman (migrasi `004_question_types_sections.sql`)

- **Skema**: `questions` + `type TEXT NOT NULL DEFAULT 'LIKERT' CHECK (type IN ('LIKERT','CHOICE'))`, `section VARCHAR(100) NULL` (judul bagian, mis. "Bagian A — Persepsi Produk dan Harga"), `options JSONB NULL` (array 2–6 teks, A–F), `other_option SMALLINT NULL` (nomor opsi "lain", 1–6). `answers` + `other_text VARCHAR(200) NULL`. `settings` + `pagination_mode TEXT DEFAULT 'SECTION' CHECK IN ('SECTION','FIXED')`, `questions_per_page SMALLINT DEFAULT 10 CHECK IN (5,10,15)`.
  - Nilai jawaban tetap integer 1–6 (CHECK lama tetap berlaku): Likert = skala, pilihan ganda = nomor opsi (A=1 … F=6). Maks 6 opsi; lebih dari itu butuh migrasi baru (catat).
- **Validator** `shared/src/validators/question.js`, `survey.js` (`{ value, otherText? }` strict), `question-import.js` (kolom baru `jenis` likert/pilihan, `bagian`, `opsi_a`…`opsi_f`, `opsi_lain` huruf), `admin-settings.js`.
- **Server**: `survey.service.js` validasi per jenis (Likert 1–6; pilihan 1..jumlah opsi; `otherText` hanya untuk opsi lain, di-trim). Autosave menerima opsi lain tanpa teks sementara; **submit** menghitung soal pilihan-lain tanpa teks sebagai kosong (`INCOMPLETE_SURVEY`). `getSurvey` mengirim `type`, `section`, `options`, `otherOption`, plus jawaban `{value, otherText}`. Versi soal baru bila teks, jenis, opsi, atau opsi-lain berubah pada soal berjawaban (`question.service.js:74-111`, `question-import.service.js:47-55`). Attention check tetap Likert saja.
- **Acak urutan**: dalam mode SECTION, `randomizeQuestionOrder` mengacak **di dalam bagian**, urutan bagian tetap (`lib/question-order.js`).
- **Pagination**: fungsi murni `shared/src/survey-pages.js` `buildPages(questions, { mode, perPage })`: SECTION = kelompokkan soal berurutan per `section`, bagian > N dipecah rata (15 dengan N=10 → 8+7); FIXED = potong per N. Plus `firstEmptyOnPage`.
- **UI responden** (`SurveyPage.vue`, pecah bila > 300 baris): judul bagian, progress "Halaman x dari y" + "Soal terjawab X dari N", Kembali/Lanjut; Lanjut memeriksa soal kosong di halaman itu → scroll + fokus. Halaman terakhir menampilkan "Lanjut ke Belanja" (FR-S-07). Halaman disimpan di `sessionStorage`, divalidasi terhadap jawaban server. Auto-advance hanya di dalam halaman. Komponen baru `ChoiceOptions.vue` (radiogroup kartu A–F ≥ 44 px, panah/huruf A–F di keyboard) dan textarea "lain" (autosave debounce 600 ms, `aria-live` status simpan). `QuestionCard.vue` memilih `LikertPills` atau `ChoiceOptions`.
- **Admin**: `QuestionForm.vue`/`question-form.js` (jenis, bagian, editor opsi 2–6, tandai opsi lain, label Likert), badge jenis di `QuestionsPage.vue`, `RespondentAnswers.vue` menampilkan huruf + teks lain, template impor soal + `templates.js`. `SettingsPage.vue`: mode pagination + N.
- **Ekspor**: sheet `Jawaban_Likert` diganti nama `Jawaban_Survei` (tetap 8 sheet): kolom `Soal_<kode>` = angka (Likert) atau huruf (pilihan), plus `Soal_<kode>_Lain` untuk soal yang punya opsi lain (aman formula injection). `Kamus_Soal` + `Jenis`, `Bagian`, `Opsi_A`…`Opsi_F`, `Opsi_Lain`.
- **Instrumen 60 soal**: `seed-data.js` `SEED_QUESTIONS` diganti 60 soal PDF (kode `V01_1` dst., bagian, opsi, urutan 1–60; label Likert 1–6 sesuai PDF). Untuk DB dev yang sudah berisi soal dummy, sediakan `docs/instrumen/kuesioner-60.xlsx` (dibangkitkan skrip dari data yang sama) untuk diimpor admin. Teks soal ditinjau ulang terhadap PDF.
- **PRD/AGENTS**: §5.3 (FR-S-01…08), §6.3, §6.4 (FR-A-11, FR-A-15), §7 BR-01, §8, §11; AGENTS §4.9 ("Likert = integer 1–6; pilihan ganda = nomor opsi 1–6").
- **Tes**: unit `buildPages`/`firstEmptyOnPage`, validator soal/jawaban/impor/settings; integrasi autosave per jenis (nilai di luar opsi 422, otherText pada opsi bukan-lain ditolak), submit pilihan-lain tanpa teks → `INCOMPLETE_SURVEY`, versi soal saat opsi berubah, acak dalam bagian, ekspor kolom huruf + `_Lain`; e2e @360/@1280: Lanjut terhalang soal kosong, refresh kembali ke halaman benar, pilih F + isi teks, submit akhir.

### 5. Gambar soal opsional (migrasi `005_question_image.sql`)

Seperti rencana lama: `questions.image_path` ikut disalin ke versi baru, pipeline upload foto produk (magic bytes, 2 MB, jpg/png/webp, nama acak, sharp), upload/hapus di form soal + upload massal by kode soal (pola `ProductPhotoBulkPage.vue`), kolom `Gambar` di `Kamus_Soal`, tampil di `QuestionCard.vue` (`loading="lazy"`, rasio terkunci, `alt`), pas di 360 px.

### 6. R11 (paling akhir)

Seperti rencana lama: uji beban `pnpm loadtest` (autocannon, 500 bersamaan dari satu IP, p95 < 500 ms, 0 5xx), `docs/DEPLOY.md` (satu instance Node, Nginx + `TRUST_PROXY=1`, PG 16+, backup, env, buka/tutup survei), hardening R11 dari PLAN-REBUILD.

## Catatan terbuka (tidak dikerjakan, dicatat di PLAN-NEXT)

- PDF menyebut responden tanpa pengalaman live shopping perlu disaring/alur khusus. Belum diminta; tunggu keputusan pemilik.
- Produk dummy seed masih fashion/parfum; ganti ke komponen motor bila pemilik mengirim daftar produk (lewat impor Excel).

## Verifikasi

Tiap langkah: `pnpm db:migrate` (dev + test), `pnpm lint && pnpm test && pnpm test:e2e` hijau. Cek manual `pnpm dev`: pratinjau dari `/admin/pratinjau` sampai struk; form data diri 360 px dengan dua dropdown; katalog sama untuk dua responden; survei 60 soal per bagian (Bagian C terpecah 8+7 pada N=10), pilih F + teks; unduh ekspor dan periksa `Data_Responden` (Pendapatan, PayLater) serta `Jawaban_Survei` (huruf + `_Lain`).
