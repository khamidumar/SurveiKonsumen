# Catatan Keputusan & Asumsi Proyek (DECISIONS.md)

Dokumen ini mencatat setiap keputusan arsitektur, asumsi, penyimpangan kecil dari PRD, atau penyesuaian lingkungan yang diambil selama pengerjaan proyek. Format: tanggal, konteks, keputusan, alasan, dampak/alternatif yang ditolak.

---

## 2026-12-06 — Penyesuaian Lingkungan (PostgreSQL 19 Windows & pnpm 12)

- **Konteks:** Pemilik repo tidak menggunakan Docker Desktop (H-01 diubah). PostgreSQL versi 19 terpasang langsung di Windows (`localhost:5432`, database `survei`, user `survei`, password `survei`). `pnpm` versi 12.26.0 sudah terpasang global. Node.js versi 26.13.1.
- **Keputusan:**
  1. `DATABASE_URL` di `.env` dan `.env.example` mengarah ke PostgreSQL lokal Windows (`postgresql://survei:survei@localhost:5432/survei?schema=public`).
  2. `docker-compose.yml` tetap dipertahankan sebagai utilitas opsional (menggunakan image `postgres:16`) sesuai PRD §14, tetapi tidak wajib dipakai karena PostgreSQL 19 sudah aktif native di Windows.
  3. Bukti DoD "database siap" diubah dari `pnpm db:up` menjadi `pnpm db:migrate` sukses terhadap database lokal dan `GET /api/health` mengembalikan status ok.
  4. Versi PostgreSQL (v19) dan Node.js (v26.13.1) dicatat; jika Prisma atau dependensi mengalami inkonsistensi versi, agen akan berhenti dan bertanya.
- **Alasan:** Menyesuaikan dengan infrastruktur native pengembang tanpa melanggar fungsionalitas database yang dibutuhkan Prisma.
- **Alternatif yang ditolak:** Memaksa instalasi Docker Desktop (ditolak karena pengembang memilih layanan native Windows).

---

## 2026-12-06 — Pemilihan versi dependensi M0

- **Konteks:** PRD menetapkan Next.js 15+, TypeScript strict, Tailwind, Prisma, PostgreSQL 16. Registry menyediakan Next 16.5.0, Prisma 8.0.0-rc (belum stabil), Tailwind 4.3.5, TypeScript 7.0.2.
- **Keputusan:**
  1. **Next.js 16.5.0** (memenuhi "15+", versi stabil terbaru). Dokumentasi internal Next 16 dibaca dari `node_modules/next/dist/docs/`.
  2. **React 19.3.1**, **TypeScript 5.9.3** (bukan TS 7 yang baru; menghindari risiko kompatibilitas lint/Next).
  3. **Prisma & @prisma/client 6.19.3**. Prisma 7/8 mengubah arsitektur client (driver adapter) dan versi 8 masih RC; Prisma 6 paling sesuai dengan skema acuan PRD §8.1.
  4. **Tailwind CSS 3.4.19** + `tailwind.config.ts` (bukan Tailwind 4 yang CSS-first) agar token tema dan pola shadcn/ui di PRD mudah diterapkan.
  5. **Vitest 5.1.2**, **ESLint 9.39.5** (flat config), **Prettier 3.10.2**.
  6. pnpm 12 memblokir postinstall secara default; izin build (`prisma`, `@prisma/client`, `@prisma/engines`, `esbuild`) disimpan di `pnpm-workspace.yaml` (`allowBuilds`), bukan di `package.json`.
- **Alasan:** Stabil, terdokumentasi, dan konsisten dengan contoh skema/struktur PRD; menghindari lompatan major yang belum teruji.
- **Dampak:** Jika kelak ingin upgrade Next/Prisma/Tailwind, lakukan sebagai tugas tersendiri dengan tes penuh. PRD menyebut PostgreSQL 16 sedangkan lingkungan memakai 19; koneksi & query dasar sudah diverifikasi (lihat catatan M0).

---

## 2026-12-06 — Struktur route group `(public)`

- **Konteks:** PRD §14 menaruh halaman publik di `src/app/(public)/`, sedangkan file todo M0 menyebut `src/app/page.tsx`.
- **Keputusan:** Memakai route group `src/app/(public)/page.tsx` agar sesuai struktur PRD; URL tetap `/`.
- **Alasan:** Menghindari pemindahan file saat M3 menambah `/mulai`, `/survei`, dan seterusnya.
- **Dampak/Alternatif yang ditolak:** Menaruh semua halaman publik langsung di `src/app/` (ditolak: menyimpang dari PRD §14).

---

## 2026-12-06 — Blokir sementara `prisma migrate dev` (shadow database)

- **Konteks:** `pnpm db:migrate` (`prisma migrate dev`) gagal dengan `P3014: permission denied to create database`. Role `survei` tidak memiliki hak `CREATEDB`, sehingga Prisma tidak bisa membuat shadow database. `prisma migrate deploy` dan koneksi `SELECT 1` berhasil, jadi PostgreSQL 19 + Prisma 6.19.3 kompatibel.
- **Keputusan:** Tidak mengubah skrip `db:migrate` dan tidak memakai `db push` sebagai pengganti. Menunggu manusia memberikan hak `CREATEDB` kepada role `survei` (atau menyediakan shadow database) — lihat HUMAN-ACTIONS H-17.
- **Alasan:** `migrate dev` adalah alur wajib AGENTS.md §5 dan dibutuhkan pada M1 untuk membuat migrasi skema nyata.
- **Dampak:** Verifikasi DoD M0 ("`pnpm db:migrate` sukses") tertunda sampai H-17 selesai. Tugas lain M0 tetap dikerjakan.

---

## 2026-12-06 — Tes wajib memakai database terpisah (`DATABASE_URL_TEST`)

- **Konteks:** AGENTS.md §7 mewajibkan tes DB memakai database terpisah. Instruksi pemilik: tes harus gagal/berhenti jika `DATABASE_URL_TEST` kosong atau sama dengan `DATABASE_URL`.
- **Keputusan:**
  1. `src/tests/setup.ts` memanggil `resolveTestDatabaseUrl()` (fungsi murni di `src/tests/test-env.ts`) sebelum modul aplikasi diimpor.
  2. Jika `DATABASE_URL_TEST` kosong atau identik dengan `DATABASE_URL`, seluruh suite gagal dengan pesan jelas.
  3. `process.env.DATABASE_URL` ditimpa dengan `DATABASE_URL_TEST` agar `PrismaClient` aplikasi menunjuk DB tes.
  4. `.env.example` mencantumkan `DATABASE_URL_TEST` sebagai variabel wajib untuk tes.
- **Alasan:** Mencegah tes integrasi menghapus/mengotori data penelitian di DB pengembangan.
- **Dampak:** Menjalankan `pnpm test` membutuhkan database tes yang aktif. Saat pemeriksaan, `.env` belum berisi `DATABASE_URL_TEST`; nilainya diturunkan dari `DATABASE_URL` + nama DB `survei_test` yang diberikan pemilik, koneksi diverifikasi, lalu baris ditambahkan ke `.env` lokal (tidak di-commit).

---

## 2026-12-06 — Penghapusan `baseUrl` yang deprecated dari `tsconfig.json`

- **Konteks:** VS Code/TypeScript memberi peringatan bahwa opsi `baseUrl` sudah deprecated dan akan berhenti berfungsi di TypeScript 7.0.
- **Keputusan:** Menghapus `"baseUrl": "."` dari `tsconfig.json`; `paths` tetap `"@/*": ["./src/*"]` karena TypeScript versi sekarang sudah me-resolve `paths` relatif terhadap `tsconfig.json` tanpa `baseUrl`.
- **Alasan:** Menghindari peringatan/kegagalan di TypeScript 7.0 dan menyederhanakan konfigurasi.
- **Dampak:** Alias `@/` tetap bekerja di aplikasi, `tsc`, Next.js build, dan Vitest (`vitest.config.mts` tetap punya alias eksplisit). `pnpm lint`, `pnpm typecheck`, `pnpm test` (5 file / 21 tes), dan `pnpm build` semuanya hijau. `ignoreDeprecations` tidak dipakai.

---

## 2026-12-06 — Implementasi seed idempoten (M1)

- **Konteks:** PRD §15 membutuhkan seed yang aman dijalankan berulang; Prisma 6.19 menandai konfigurasi `package.json#prisma` sebagai deprecated.
- **Keputusan:**
  1. Data seed statis di `src/lib/seed/data.ts`; logika upsert di `src/lib/seed/seed.ts`; `prisma/seed.ts` hanya pembungkus CLI.
  2. `db:seed` menjalankan `tsx prisma/seed.ts` (tanpa `package.json#prisma`), sehingga tidak ada peringatan deprecation Prisma.
  3. Semua entitas memakai `upsert` + `update: {}` agar data yang sudah diubah admin tidak tertimpa saat seed diulang.
  4. Admin dibuat dari `ADMIN_EMAIL`/`ADMIN_PASSWORD` env, di-hash `bcryptjs` cost 12, `mustChangePassword = true`; seed gagal jelas bila env kosong atau password < 10 karakter. Password tidak pernah dicetak.
- **Alasan:** Idempoten, aman untuk data penelitian, dan bebas secret hardcode.
- **Dampak:** `prisma db seed` standar tidak dipakai; gunakan `pnpm db:seed`.

---

## 2026-12-06 — Tes integrasi berurutan & migrasi database tes (M1)

- **Konteks:** Seluruh file tes integrasi berbagi satu `DATABASE_URL_TEST`; beberapa tes menghitung total baris (seed 10 soal/30 produk) sehingga eksekusi paralel dapat membuat hasil tidak deterministik.
- **Keputusan:**
  1. `vitest.config.mts` memakai `fileParallelism: false` untuk menjalankan file tes berurutan.
  2. `src/tests/global-setup.ts` menjalankan `prisma migrate deploy` sekali ke database tes sebelum suite dimulai.
  3. Setiap file tetap memakai `src/tests/setup.ts` yang menimpa `DATABASE_URL` dengan `DATABASE_URL_TEST` dan menolak jika kosong/sama dengan DB dev.
- **Alasan:** Hasil tes deterministik dan database tes selalu mengikuti migrasi terbaru.
- **Dampak:** Suite sedikit lebih lambat, tetapi tidak ada lagi risiko tabrakan data antarfile.

---

---

## 2026-12-06 � Autentikasi admin JWT & validasi env (M2)

- **Konteks:** PRD �6.1/�13.1 mewajibkan sesi admin JWT HttpOnly (8 jam), lockout 5�/15 menit, rate limit login, verifikasi Origin, dan validasi env saat startup.
- **Keputusan:** 1. Sesi stateless via `jose` HS256 (issuer `survei-admin`, expiry 8 jam); logout membatalkan cookie saja (stateless). 2. Proxy (`src/proxy.ts`) menggantikan `middleware.ts` (Next 16). 3. Rate limit memakai `rate-limiter-flexible` `RateLimiterMemory` (5 percobaan/menit per key IP). 4. Env divalidasi Zod di `src/instrumentation.ts` (SESSION_SECRET min 32, bukan placeholder; DATABASE_URL wajib). 5. `next-env.d.ts` masuk `.gitignore` + `git rm --cached`.
- **Alasan:** Menyusui PRD tanpa menambah tabel sesi; validasi env mencegah startup dengan konfigurasi tidak aman.
- **Dampak:** `pnpm build` menampilkan peringatan `process.exit` di Edge runtime (instrumentation); build tetap lolos. JWT expiry diperbaiki menjadi `Date` (bug awal: angka detik dipakai sebagai timestamp epoch).

---

---

## 2026-12-06 — Playwright untuk smoke responsif UI (M2/M3+)

- **Konteks:** AGENTS.md mewajibkan verifikasi responsif 360/1280 (e2e viewport) dan gate `pnpm test:e2e` mulai M3. Repo belum punya Playwright.
- **Keputusan:** Menambah devDependency `@playwright/test` dan `playwright.config.ts` + `e2e/responsive.spec.ts` (smoke scroll horizontal pada 360/390/768/1280). Tes login admin memakai kredensial dari `.env` (tidak di-hardcode).
- **Alasan:** Dependensi kecil yang langsung dibutuhkan untuk gate e2e; sesuai AGENTS.md §9.
- **Dampak:** Perlu `pnpm exec playwright install chromium` (atau Chrome terpasang) di mesin lokal.

---

## 2026-12-06 — PRD v1.2: tambah fitur impor soal Excel/CSV (di luar PRD v1.1)

- **Konteks:** Permintaan pemilik (perubahan lingkup) untuk menambah impor soal dari Excel/CSV. PRD v1.1 belum mencakup ini (hanya impor produk FR-A-30 s.d. FR-A-33).
- **Keputusan:** PRD diperbarui ke v1.2 dengan FR-A-15 s.d. FR-A-19 (§6.4). Tugas implementasi ditambahkan sebagai M5-T06 (akhir M5), bukan M4. Impor soal wajib pakai ulang parser/alur pratinjau-konfirmasi impor produk melalui modul bersama `src/lib/excel/` (tanpa duplikasi).
- **Alasan:** Menjaga konsistensi alur impor (template/preview/commit, importToken, transaksi, batas, exceljs) dan menghindari dua implementasi parser yang berbeda.
- **Dampak/Alternatif yang ditolak:** Menambah scope (diterima atas permintaan pemilik). Alternatif ditolak: implementasi impor soal terpisah/duplikat dari impor produk; mengerjakan impor soal di M4 (ditolak, M4 fokus survei Likert).

---

## 2026-12-06 — Rate limit & lockout in-memory (dev/single instance) — perlu store bersama di produksi

- **Konteks:** Implementasi rate limit (`src/lib/rate-limit.ts`, rate-limiter-flexible) dan lockout login admin menyimpan state di memori proses.
- **Keputusan:** Diterima untuk dev/single instance saat ini. Produksi multi-instance butuh store bersama (Redis/distributed) agar limit/lockout konsisten antar instance.
- **Alasan:** Menjaga kesederhanaan M2/M3 tanpa menambah infra; perilaku tetap benar pada single instance.
- **Dampak/Alternatif yang ditolak:** Pada multi-instance, limit bisa ditembus per-instance. Akan ditangani di M9: abstraksi limiter disiapkan agar backend store bisa diganti ke Redis (tanpa ubah call-site). Alternatif ditolak: pasang Redis sekarang (di luar scope/infra saat ini).

---

## 2026-12-06 — Freeze questionOrder responden saat soal berversi (M4, perbaikan 3e)

- **Konteks:** Responden berstatus SURVEYING bisa sudah punya `questionOrder` beku + jawaban. Jika admin mengedit teks soal berjawaban, sistem membuat versi baru (ID baru, versi lama `isCurrent=false`). Tanpa penanganan, GET/submit bisa mengganti soal beku dengan versi baru dan jawaban lama (terikat ke ID lama) tidak cocok → submit gagal (INCOMPLETE_SURVEY).
- **Keputusan:** Saat `questionOrder` responden sudah ada (beku), GET/submit memakai ID beku tersebut sebagai set soal wajib. Soal beku yang sudah tidak current tetap di-resolve selama belum di-soft-delete. Soal aktif baru tidak ditambahkan ke set beku (set tetap dibekukan). Jika belum ada order beku, order dibangun dari soal aktif saat ini.
- **Alasan:** Menjaga integritas jawaban/snapshot responden yang sedang mengisi dan mencegah submit gagal akibat perubahan admin.
- **Dampak/Alternatif yang ditolak:** Responden yang sudah mulai tidak melihat soal baru yang ditambah setelah order dibekukan (konsisten dengan "freeze"). Alternatif ditolak: memindahkan jawaban ke ID versi baru otomatis (lebih berisiko dan tidak eksplisit).

---

## 2026-12-06 — PRD v1.3: unggah foto produk massal (perubahan lingkup, dokumen saja)

- **Konteks:** Permintaan pemilik: tambah fitur unggah foto produk massal. Sebelumnya hanya upload foto satuan (FR-A-22) dan `foto_url` impor sebagai referensi.
- **Keputusan:** PRD diperbarui ke v1.3. Tambah FR-A-25 s.d. FR-A-29 (preview+commit, pencocokan nama file=`kode_produk` case-insensitive, batas 100 file/2MB/jpg-png-webp, magic bytes, normalisasi 1200px via StorageDriver, opsi timpa default mati, commit atomik + cleanup orphan, AuditLog, guard/rate limit). Endpoint: `POST /api/admin/products/photos/preview` dan `POST /api/admin/products/photos/commit`. `foto_url` impor tetap opsional (hanya bila belum ada foto upload); keputusan M5 "simpan URL referensi tanpa unduh" dipertahankan + peringatan UI link luar/Google Drive bukan gambar langsung. Unggah ZIP ditunda (backlog §20, risiko zip-bomb/path traversal).
- **Alasan:** Mempercepat pengisian foto katalog nyata tanpa mengubah model data (pakai `Product.imagePath` yang sudah ada) dan tetap aman (preview dulu, tidak simpan sebelum konfirmasi).
- **Dampak/Alternatif yang ditolak:** Menambah scope M5 (M5-T07). Alternatif ditolak: unggah ZIP sekarang (risiko keamanan), mengunduh `foto_url` otomatis (risiko SSRF/ukuran/tipe; tetap ditunda), menimpa foto default tanpa konfirmasi.

---

## 2026-12-06 — M5: dependensi sharp + exceljs

- **Konteks:** M5 butuh normalisasi dimensi foto (maks 1200px, StorageDriver) dan parsing .xlsx/.csv.
- **Keputusan:** Menambah `sharp` (resize/normalisasi gambar) dan `exceljs` (parse/generate xlsx, sesuai stack PRD). Keduanya dependensi kecil yang dibutuhkan PRD.
- **Alasan:** PRD mengharuskan exceljs; normalisasi foto wajib (FR-A-22/FR-A-25) dan sharp adalah implementasi paling aman/umum untuk Node.
- **Dampak/Alternatif yang ditolak:** Alternatif ditolak: parser CSV manual (xlsx tidak tercakup), resize manual tanpa lib (rawan). Diterima sebagai bagian stack M5.

---

## 2026-12-06 — M5 follow-up: upsert produk by kode saja + peringatan foto_url + cleanup temp foto

- **Konteks:** Koreksi M5 sebelum M6 (A/B). PRD FR-A-32 mensyaratkan upsert berdasarkan `kode_produk` saja (unik). PRD v1.3 FR-A-28 mensyaratkan peringatan foto_url eksternal (tidak permanen, Google Drive/link halaman bukan gambar langsung) dan foto_url hanya dipakai bila belum ada foto upload.
- **Keputusan:**
  - A: Upsert impor produk dikunci ke kunci `kode` saja (sudah sesuai schema `@unique` + kode route). Ditambah tes "ubah grup pada kode sama => update, bukan duplikat".
  - B: Preview impor produk menampilkan peringatan global + per-baris untuk `foto_url` eksternal (bukti: `src/app/api/admin/products/import/preview/route.ts` mengembalikan `warnings/fotoUrlWarnings`; `src/app/admin/produk/impor/page.tsx` menampilkannya; tes `src/tests/product-import.test.ts` memverifikasi). Penegakan "foto_url hanya dipakai bila belum ada foto upload" ada di commit route (`shouldApplyFotoUrl`).
  - B: Ditambah `cleanupStaleTempDirs(TTL 1 jam)` di `src/lib/storage/photo-import.ts`, dipanggil oportunistik saat preview foto massal; tes `src/tests/photo-mass-import.test.ts`.
  - M5-T08 (blok opsional) **TIDAK dikerjakan**, ditunda ke M8 (sesuai instruksi pemilik repo).
- **Alasan:** Integritas data produk (tanpa duplikat kode) dan kejelasan risiko foto_url eksternal.
- **Dampak:** Perilaku impor lebih aman/prediktif; folder temp foto yatim dibersihkan otomatis.

## 2026-12-07 — M7 Behavior Log: pembagian event server vs klien, isolasi kegagalan, urutan waktu

- **Konteks:** PRD §5.4/§8.1/§9.1/§11/§13.2 mewajibkan pencatatan perilaku responden. Skema `BehaviorEvent` + enum `EventType` sudah ada sejak M1; M7 tidak menambah skema/migrasi baru.
- **Keputusan:**
  1. **Event aksi server dicatat server di transaksi yang sama** dengan aksinya: `STAGE_ENTER`, `STAGE_COMPLETE`, `CART_ADD`, `CART_QTY_CHANGE`, `CART_REMOVE`, `INSUFFICIENT_BALANCE`, `CHECKOUT_SUCCESS`. Tujuannya agar tidak bisa hilang/dipalsukan klien.
  2. **Event murni UI dicatat klien** via `POST /api/events`: `PRODUCT_VIEW_OPEN`, `PRODUCT_VIEW_CLOSE`, `CATEGORY_FILTER`, `CHECKOUT_CONFIRM_OPEN`, `CHECKOUT_CONFIRM_CANCEL`. Endpoint mengabaikan tipe server-only yang dikirim klien (200, tidak disimpan).
  3. **Kegagalan pencatatan event tidak menggagalkan aksi utama.** Helper `recordBehaviorEvent` membungkus insert event dengan `SAVEPOINT`/`ROLLBACK TO SAVEPOINT` di dalam transaksi Prisma, menangkap error, lalu mencatat log error tanpa PII (hanya `respondentId`, tipe, kode error). Aksi utama tetap commit.
  4. **Penolakan saldo tetap tercatat.** Pada `INSUFFICIENT_BALANCE`, transaksi tidak melempar error; ia mencatat event penolakan lalu mengembalikan hasil "rejected" sehingga transaksi commit hanya berisi event (tanpa perubahan keranjang), dan route mengembalikan HTTP 422.
  5. **Urutan analisis memakai `serverTs` (+ `id`).** `clientTs` klien tetap disimpan apa adanya untuk diagnosis, tetapi tidak dipakai untuk pengurutan; jika jam klien menyimpang, data tetap tersimpan.
  6. **Batas endpoint events:** maks 50 event/batch, Zod `.strict()`, enum `EventType`, `productId` wajib ada di `ProductDisplay` responden, `durationMs` integer 0..1.800.000, `meta` objek primitif ≤1 KB dengan denylist kunci PII, `clientTs` ISO valid. Status tidak aktif/`COMPLETED` diabaikan diam-diam (200). Rate limit per responden + per IP.
  7. **Klien:** antrean + batching (flush saat 20 event atau ≤5 detik), `navigator.sendBeacon` saat `visibilitychange`/`pagehide`, retry maksimal 3 dengan backoff, tidak pernah memunculkan error ke responden. Finalizer dipakai agar `PRODUCT_VIEW_CLOSE` tetap terkirim saat tab ditutup dengan modal terbuka.
- **Alasan:** Memisahkan tegas event yang butuh integritas server dari event observasi UI, tanpa menambah tabel baru dan tanpa mengorbankan aksi utama bila logging gagal.
- **Dampak/Alternatif yang ditolak:** Alternatif mencatat semua event lewat batch klien ditolak (bisa hilang/dipalsukan). Alternatif mencatat event setelah transaksi commit ditolak (tidak atomik). Alternatif membiarkan error insert menggagalkan transaksi ditolak (melanggar prinsip "logging tidak boleh merusak aksi").

---

## 2026-05-07 — M6 simulasi belanja: locking, idempoten, snapshot katalog

- Konteks: M6 butuh validasi saldo server-side anti race condition, checkout atomik/idempoten, dan katalog deterministik yang tidak bocor.
- Keputusan:
  - Katalog: `GET /api/shop/catalog` generate sekali (transaksi + unique `respondentId,productId`) lalu baca snapshot `ProductDisplay`; respons klien tidak menyertakan `kriteria`/penanda dominan.
  - Keranjang: `PUT /api/shop/cart/items/:productId` memakai transaksi Prisma + `SELECT ... FOR UPDATE` pada row `Respondent` sebelum hitung total; harga selalu dari snapshot server.
  - Checkout: `POST /api/shop/checkout` idempoten (order existing dikembalikan) + atomik (buat order+items, set COMPLETED, hitung dominan BR-10 dalam satu transaksi).
  - BR-10 tie-break: qty desc, subtotal Rp desc, lalu key alfabet asc (deterministik).
  - UI: optimistic cart update dengan rollback saat server tolak (saldo/qty/katalog/stage); `beforeunload` best-effort.
- Alasan: Sesuai PRD §7/§10/§13.3 (server source of truth, integer Rupiah, no race, idempoten, snapshot).
- Dampak/Alternatif: Konkurensi sangat tinggi bisa diserialkan oleh row lock (benar untuk integritas; throughput bukan target). Event `CATEGORY_FILTER` (P1) belum dipersisten karena belum ada tabel event.

---

## 2026-12-07 — M8-T00 script data demo (`pnpm db:seed:demo`)

- **Konteks:** M8 butuh data uji yang realistis untuk daftar responden, detail, ekspor 8 sheet, dan pengujian formula injection. Mengandalkan responden manual lambat dan tidak mencakup kasus tepi (drop-off, `dupFlag`, attention check gagal, nama berbahaya).
- **Keputusan:**
  1. Script dev-only `pnpm db:seed:demo` (`prisma/seed-demo.ts` → `runDemoSeed` di `src/lib/seed/demo.ts`) membuat 12 responden sintetis berprefiks `[DEMO]` dengan status beragam: `COMPLETED` pria/wanita (lengkap dengan `Answer`, `ProductDisplay`, `CartItem`, `Order`/`OrderItem`, `BehaviorEvent`), `SHOPPING` drop-off (keranjang terisi, tanpa order), `SURVEYING` drop-off (jawaban parsial), dan `REGISTERED`; satu `dupFlag=true`, satu `attentionPassed=false`.
  2. Sebagian nama dan teks relasi (snapshot produk, `questionTextSnap`, meta event) sengaja diawali `=`, `+`, `-`, `@`, tab, atau CR untuk menguji escaper formula injection di semua sheet.
  3. Guard keras: menolak bila `NODE_ENV=production`, mewajibkan flag `--yes`, dan hanya mengizinkan database bernama `survei` atau `survei_test` (dibaca dari `DATABASE_URL`). Tidak ada secret/PII nyata; data sepenuhnya sintetis.
  4. Idempoten: setiap kali dijalankan, hanya baris `[DEMO]` yang dihapus lebih dulu (cascade ke turunannya), lalu dibuat ulang. Data non-demo tidak disentuh.
  5. Fungsi yang sama dipakai sebagai fixture tes integrasi (`src/tests/demo-seed.test.ts`); tes membersihkan `[DEMO]` sebelum/sesudah.
- **Alasan:** Data uji deterministik, aman, dan mencakup kasus tepi M8 tanpa menambah dependensi atau mengubah skema.
- **Dampak/Alternatif yang ditolak:** Menambah responden demo ke `db:seed` biasa ditolak agar database penelitian tidak tercemar data palsu. Membuat data acak setiap kali ditolak agar hasil ekspor dapat diverifikasi berulang.

## 2026-12-07 ? M8 Ekspor/Responden Admin: bentuk ekspor, CSV, dan purge

- **Konteks:** M8 membutuhkan daftar/detail responden admin, ekspor 8 sheet PRD ?11, CSV per sheet (P1), dan zona bahaya hapus data uji coba.
- **Keputusan:**
  1. **XLSX streaming, CSV workbook biasa.** XLSX memakai `ExcelJS.stream.xlsx.WorkbookWriter` + `PassThrough` untuk skala. CSV memakai `ExcelJS.Workbook` biasa lalu `csv.writeBuffer({ sheetName })` karena endpoint CSV hanya satu sheet.
  2. **Satu fungsi isi workbook (`populateExportWorkbook`) dipakai bersama** oleh jalur XLSX dan CSV agar header/urutan/nilai/sanitasi identik.
  3. **Sanitasi formula injection terpusat** di `src/lib/excel/sanitize.ts` (`textCell`) dan dipakai semua sheet/CSV; sel berawalan `= + - @ tab CR` diprefix `'`.
  4. **Harga/total ekspor dari snapshot.** `OrderItem` dan `ProductDisplay.snapshot` adalah sumber nilai uang/harga; tidak membaca harga produk live untuk data historis.
  5. **Tombol ekspor di dashboard admin** (`/admin`) sebagai tautan unduh `GET /api/admin/export?scope=all`; API tetap mendukung scope/format/sheet.
  6. **Purge inline form** di `/admin/pengaturan` (bukan modal): wajib ketik `HAPUS` + password admin, POST ke `/api/admin/danger/purge-respondents`, audit `ADMIN_PURGE_RESPONDENTS`; hanya data turunan responden yang dihapus.
- **Alasan:** Memenuhi PRD ?11/?13.1 dengan perubahan minimal, reuse logika ekspor, dan jejak audit untuk aksi destruktif.
- **Dampak/Alternatif yang ditolak:** Menulis ulang generator CSV terpisah ditolak (risiko drift kolom). Purge tanpa password/konfirmasi ganda ditolak (aksi destruktif). Ekspor harga dari tabel produk live ditolak (melanggar snapshot historis).

## 2026-12-07 — Tema admin RetroWave, responden tetap terang

- **Konteks:** Pemilik meminta tema RetroWave (navy + neon pink/ungu/biru, Bebas Neue + Poppins) dan bertanya tema yang cocok untuk responden dan admin. PRD v1.3 §12.1 sebelumnya menetapkan "mode terang saja".
- **Keputusan:**
  1. Tema RetroWave **hanya untuk `/admin/**`**: token CSS terlingkup di kelas `.theme-retrowave` (`src/app/globals.css`) yang dipasang pada wrapper `src/app/admin/layout.tsx`. `:root` (tema responden) tidak diubah.
  2. Font Bebas Neue (judul `h1`, logo) dan Poppins 400–700 (isi) dimuat lewat `next/font` **hanya di layout admin**, sehingga halaman responden tidak ikut mengunduhnya. Bobot 300 (light) dari design system tidak dipakai demi keterbacaan tabel.
  3. Warna design system disesuaikan agar lolos WCAG 2.1 AA di latar navy: pink primer dicerahkan (`334 100% 63%`) dengan teks tombol navy; merah dan biru dicerahkan (`345 100% 68%`, `217 100% 70%`) agar badge kecil lolos 4,5:1. Varian tombol `neon` memakai gradien `#D6005C → #8338EC` dengan teks putih (#FF006E asli hanya ~3,8:1 dengan putih). Ungu #8338EC hanya untuk dekorasi/gradien (~3,5:1 sebagai teks).
  4. Warna Tailwind hardcode di halaman admin (emerald/amber/rose/red/sky/violet/slate) diganti token semantik (`success`, `warning`, `destructive`, `info`, `primary`, `muted`) + opacity (`bg-success/15`). Token baru: `info`. Komponen responden tidak disentuh.
  5. Dependensi dev kecil `@axe-core/playwright` untuk tes kontras otomatis `e2e/theme.spec.ts` (juga dipakai nanti di M9-T02).
- **Alasan:** Admin adalah peneliti, jadi tampilannya bebas. Tampilan responden adalah bagian dari instrumen penelitian: tema neon yang mencolok bisa membiaskan perilaku belanja, dan marketplace nyata berlatar terang (validitas ekologis).
- **Dampak/Alternatif yang ditolak:** Tema RetroWave di seluruh aplikasi ditolak (bias penelitian dan keterbacaan di HP untuk berbagai usia). Memakai warna design system apa adanya ditolak karena gagal kontras AA. Token terpisah `*-soft` ditolak karena opacity Tailwind pada token sudah cukup.

## 2026-12-07 — Navigasi admin: sidebar desktop yang bisa diciutkan + menu bawah melayang di HP

- **Konteks:** Pemilik meminta menu admin berupa sidebar yang bisa diciutkan/dibesarkan dengan menekan logo, ikon di setiap menu, dan di HP menu bawah yang melayang dengan popup per menu.
- **Keputusan:**
  1. **Desktop (≥ 768 px):** `AdminSidebar` (`src/components/admin/admin-sidebar.tsx`), lebar 240 px ↔ 64 px (ikon saja, nama menu tetap terbaca screen reader). Status disimpan di cookie preferensi `admin_sidebar` (path `/admin`, bukan data sensitif) yang dibaca layout server agar tidak berkedip saat dimuat.
  2. **HP (< 768 px):** `AdminBottomNav` melayang di bawah (jarak 12 px dari tepi). Menu yang punya sub-halaman (Soal, Produk, Akun) membuka popup sub-menu; menu lain langsung pindah halaman. Popup tertutup dengan ketuk di luar, Escape, atau setelah memilih.
  3. Data menu dipakai bersama (`admin-nav-items.ts`) agar sidebar dan menu bawah tidak berbeda isi. Ikon dari `lucide-react` (sudah ada di stack).
  4. Tombol **Keluar** ditambahkan ke UI (sidebar dan popup Akun) memakai endpoint `POST /api/admin/auth/logout` yang sudah ada (PRD M2: login/logout), sebelumnya belum ada tombolnya.
- **Alasan:** Sidebar di HP 360 px memakan terlalu banyak lebar; menu bawah lebih mudah dijangkau jempol. Popup sub-menu membuat halaman impor/foto massal bisa diakses langsung dari HP.
- **Dampak/Alternatif yang ditolak:** Sidebar overlay di HP ditolak pemilik (terasa memenuhi layar). Popup berisi label saja ditolak karena tidak menambah fungsi.

## 2026-12-07 — Mode Pratinjau Responden (khusus admin)

- **Konteks:** Pemilik ingin verifikasi kedua sebelum perubahan soal/produk/setting dilihat responden: admin mencoba langsung tampilan responden yang "sangat mirip" dengan aslinya.
- **Keputusan:**
  1. **Memakai halaman dan API responden yang asli**, bukan salinan UI. Responden pratinjau ditandai kolom baru `Respondent.isPreview` (migrasi `20261207061840_respondent_is_preview`, default `false`, ber-index).
  2. **Keamanan cookie ganda:** pratinjau aktif hanya bila cookie `preview_mode` (HttpOnly, 2 jam) **dan** `admin_session` valid (`getPreviewContext` di `src/lib/preview.ts`). Cookie pratinjau saja tidak memberi hak apa pun (diuji).
  3. **Alur "acc dulu"** memakai saklar `surveyOpen` yang sudah ada: pratinjau boleh mendaftar walau survei ditutup. Tidak ada sistem draf.
  4. **Pengecualian data** lewat satu filter `REAL_RESPONDENT_WHERE`: statistik dashboard, daftar responden, ekspor (responden, log, kolom soal), hitungan responden aktif dan jumlah jawaban di daftar soal, serta deteksi duplikat (pratinjau tidak menandai maupun ditandai). Versi soal tetap memperhitungkan jawaban pratinjau (lebih aman untuk integritas teks soal).
  5. `POST /api/preview/stop` sengaja di luar `/api/admin` agar "Keluar pratinjau" tetap jalan walau sesi admin habis; endpoint ini hanya menghapus cookie browser sendiri dan memeriksa Origin.
  6. **Penanda di layar responden:** tab melayang di tepi kiri. Di bawah 1024 px hanya strip 14 px karena konten responden dimulai paling dekat x = 16 px (diuji e2e: tidak menutupi tombol, tautan, input, maupun pilihan Likert di setiap tahap). Lebar sentuh 14 px di bawah aturan 44 px; diterima karena hanya admin yang melihatnya dan tingginya 112 px.
  7. Tombol "Mulai Pratinjau" membuka `/mulai` di tab yang sama (bukan tab baru) untuk menghindari pemblokir pop-up; pil "Keluar" kembali ke `/admin/pratinjau`.
  8. "Hapus data pratinjau" hanya menghapus `isPreview = true` (konfirmasi `HAPUS`, AuditLog `ADMIN_PURGE_PREVIEW`). Data ini bukan data penelitian, jadi tidak memerlukan password seperti zona bahaya.
- **Alasan:** Salinan UI pasti lama-lama berbeda dari aslinya. Memakai jalur asli menjamin yang dicoba admin sama persis dengan yang dialami responden, termasuk harga server, saldo, dan katalog 70:30.
- **Dampak/Alternatif yang ditolak:** Responden pratinjau ikut memakai nomor `seq`, sehingga ID R-xxxxx responden asli bisa melompat (misal R-00005 lalu R-00007). Tabel/skema terpisah untuk pratinjau ditolak (terlalu besar, menggandakan logika). Sistem draf/terbit untuk soal dan produk ditolak pemilik (terlalu besar; saklar survei sudah cukup).

---

# Pembangunan ulang v2 — Express + Vue + PostgreSQL (repo `d:\konsumen`)

Entri di bawah ini berlaku untuk repo baru. Entri di atas berasal dari repo lama (`d:\survei`, commit `5df37da`) dan tetap menjadi acuan perilaku.

## 2026-12-07 — R0: lokasi repo, database baru, port dev

- **Konteks:** PLAN §4 meminta database baru `survei_v2`/`survei_v2_test` dibuat manusia. Role `survei` ternyata sudah punya `CREATEDB`. Saat uji DoD R0, port 3000 sudah dipakai server Next.js aplikasi lama yang sedang berjalan; `/api/health` lewat proxy sempat dijawab aplikasi lama dan `app.listen()` gagal tanpa pesan.
- **Keputusan:**
  1. Repo baru dibangun langsung di `d:\konsumen` (bukan subfolder `survei-konsumen/`).
  2. Agen membuat `survei_v2` dan `survei_v2_test` (owner `survei`, UTF8, `template0`). Database lama `survei`/`survei_test` tidak disentuh.
  3. `.env` lokal memakai `PORT=3001` agar tidak bentrok dengan aplikasi lama; `.env.example` tetap `PORT=3000`. Proxy Vite membaca `PORT` dari `.env` di akar repo, jadi keduanya selalu sinkron.
  4. `server.js` keluar dengan kode 1 dan pesan jelas bila port terpakai (Express 5 mengirim error ke callback `listen`).
- **Alasan:** Tidak mengganggu aplikasi lama yang masih dipakai sebagai acuan.
- **Dampak:** Bila aplikasi lama dimatikan, `PORT` lokal boleh dikembalikan ke 3000.

## 2026-12-07 — R0: versi dependensi

- **Konteks:** Registry menyediakan ESLint 10 (ESLint 9 sudah ditandai deprecated), vue-router 5, Playwright 1.65.
- **Keputusan:** ESLint 10 + `@eslint/js` 10; **vue-router 4** sesuai PLAN; Pinia 4, Vite 8, Vitest 5; **`@playwright/test` dikunci 1.58.2** agar memakai browser yang sudah terpasang (`channel: "chrome"`, sama dengan repo lama); Tailwind 3.4. `vue-demi` ditandai `false` di `allowBuilds` (tidak butuh postinstall untuk Vue 3).
- **Alasan:** Versi stabil terbaru kecuali bila PLAN menetapkan major tertentu atau mesin lokal sudah punya browser yang cocok.

## 2026-12-07 — R0: `age.js` dipindah ke `shared`

- **Konteks:** PLAN §2 menaruh `age.js` di `backend/src/lib/`, tetapi validator registrasi (`shared/src/validators/respondent.js`) memakai `calculateAge` dan dipakai juga oleh frontend untuk validasi real-time.
- **Keputusan:** `age.js` di `shared/src/` (murni, hanya `Intl`). `nextRouteForStatus`, format ID responden, dan kode lanjut juga di `shared` karena dipakai kedua sisi.
- **Alasan:** Satu sumber aturan usia untuk klien dan server, tanpa melanggar aturan "backend dan frontend tidak saling mengimpor".

## 2026-12-07 — R1: repository menerima `db` eksplisit, seed lewat repository

- **Konteks:** PLAN §2: SQL hanya di `repositories/`. Seed dan migrasi berjalan sebagai skrip CLI dengan koneksi sendiri.
- **Keputusan:** Setiap fungsi repository menerima `db` (pool, client transaksi, atau `pg.Client`) sebagai argumen pertama. `backend/db/lib/seed.js` hanya memanggil fungsi repository dalam satu transaksi. Email admin seed dinormalisasi huruf kecil (login juga menormalkan huruf kecil, jadi email bercampur huruf besar tidak bisa login di aplikasi lama).
- **Alasan:** Satu tempat SQL; seed, service, dan tes memakai query yang sama.

## 2026-12-07 — R1: `seed-demo.js` dikerjakan di R9

- **Konteks:** PLAN R1 mencantumkan `seed-demo.js`, tetapi data demo membutuhkan katalog, keranjang, order, dan event (R5–R8) dan baru dipakai oleh tes ekspor R9.
- **Keputusan:** Guard bersama (`backend/db/lib/guard.js`: tolak `NODE_ENV=production`, hanya `survei_v2`/`survei_v2_test`) sudah dibuat dan diuji di R1; skrip `seed-demo.js` ditulis di R9 di atas repository yang sudah ada.
- **Alasan:** Menghindari SQL sementara di luar repository yang nanti harus ditulis ulang.

## 2026-12-07 — R2: auth admin dan perilaku yang disamakan/diperbaiki

- **Konteks:** Port `lib/auth.ts`, rute admin, dan middleware dari aplikasi lama.
- **Keputusan:**
  1. Urutan pemeriksaan sama dengan aplikasi lama: `/api/admin/**` → sesi (401) → Origin (403) → body (400); login → body (400) → Origin (403). Pesan error dan bentuk respons (`{ ok, mustChangePassword }`, setting dengan `id: 1`, `ACCOUNT_LOCKED` 423) dipertahankan.
  2. Login berhasil mereset `failedLoginCount`. PRD menyebut kunci setelah 5 gagal **beruntun**; aplikasi lama tidak pernah mereset hitungan sehingga gagal yang tidak beruntun tetap mengunci.
  3. Endpoint baru `GET /api/admin/auth/session` untuk guard router SPA (Next memakai middleware server, SPA perlu bertanya ke API). Dilindungi `requireAdmin` dan masuk daftar tes 401.
  4. IP klien = `req.ip`. `X-Forwarded-For` hanya dipercaya bila `TRUST_PROXY=true` (variabel baru di `.env.example`). Tanpa ini, rate limit bisa dielak dengan header palsu.
  5. Origin mutasi dibandingkan dengan origin `APP_URL`.
- **Alasan:** Paritas perilaku, kecuali poin 2 dan 4 yang menutup celah yang bertentangan dengan PRD §7/§13.

## 2026-12-07 — R3: ikon `@lucide/vue`, guard admin, dan e2e

- **Konteks:** `lucide-vue-next` ditandai deprecated oleh penerbitnya dan diganti `@lucide/vue` (API dan nama ikon sama). Login admin dibatasi 5×/menit per IP, sedangkan banyak spec e2e butuh sesi admin.
- **Keputusan:**
  1. Pakai `@lucide/vue` alih-alih `lucide-vue-next`; komponen hasil shadcn-vue disesuaikan importnya.
  2. Guard router (`router/admin-guard.js`) memanggil `GET /api/admin/auth/session` lewat `queryClient.fetchQuery` (cache 15 dtk); 401 → `/admin/login`. Halaman login tidak mengalihkan pengguna yang sudah login (sama dengan aplikasi lama).
  3. E2E menjalankan `pnpm build && node backend/src/server.js` di port 3100 dengan `NODE_ENV=production` dan database `survei_v2_test` (direset + seed di `e2e/global-setup.js`). Cookie sesi admin di-cache per worker Playwright agar tidak menabrak rate limit; rate limit tidak dilonggarkan.
  4. Halaman admin yang belum dibangun (soal, produk, responden, pratinjau) memakai `PlaceholderPage` sampai milestone masing-masing.
- **Alasan:** Library tetap terawat; guard SPA memakai sumber kebenaran server; tes tidak melemahkan keamanan.

## 2026-12-07 — R4: endpoint tambahan untuk SPA dan Origin pada route responden

- **Konteks:** Halaman Next.js membaca `Setting.surveyOpen` dan kode lanjut langsung dari database di server component. SPA hanya bisa lewat API. Route responden lama tidak memeriksa `Origin`, sedangkan PLAN §6.1 dan AGENTS §6 mewajibkannya untuk semua mutasi.
- **Keputusan:**
  1. `GET /api/status` (publik, `no-store`) → `{ surveyOpen, preview }` untuk landing dan guard `/mulai`. Tidak memuat data sensitif.
  2. `GET /api/me` ditambah `resumeCode` (format `ABCD-2345`) dan `isPreview` untuk header responden. Field lama tidak berubah.
  3. `POST /api/respondents` dan `/resume` memeriksa `Origin` (403 `CSRF_BLOCKED`) sebelum rate limit. Urutan sisanya sama dengan aplikasi lama: rate limit → survei dibuka → JSON rusak (400 `INVALID_BODY`) → validasi (400 `VALIDATION_ERROR`, pesan = isu pertama).
  4. Body resume tetap `{ code }` dan tidak divalidasi strict di server (paritas: nilai bukan string → 404 `INVALID_CODE`). `resumeSchema` di `shared` dipakai form frontend.
  5. Draft registrasi di `localStorage` dibaca lewat skema Zod per field (`.catch('')`), nilai rusak diabaikan.
  6. Server e2e berjalan dengan `TRUST_PROXY=true` agar fixture API dapat memakai `X-Forwarded-For` berbeda, seperti e2e lama.
- **Alasan:** Kontrak lama tetap utuh; tambahan hanya yang dibutuhkan SPA; aturan CSRF diterapkan merata.

## 2026-12-07 — R5: seed responden, jawaban soal beku, dan detail survei

- **Konteks:** Aplikasi lama menyimpan `seed = 0` untuk setiap responden, sehingga urutan soal acak dan katalog sama untuk semua orang. PRD §3 mendefinisikan seed sebagai "bilangan acak per responden". Selain itu `PUT /survey/answers/:id` lama menolak soal yang bukan `isCurrent`, padahal keputusan 2026-12-06 tetap menampilkan versi lama yang dibekukan: responden bisa macet bila soal beku belum dijawab lalu admin membuat versi baru.
- **Keputusan:**
  1. Registrasi mengisi `seed = crypto.randomInt(1, 2^31 - 1)` (PRD menang atas paritas).
  2. Jawaban diterima untuk soal current + aktif + belum dihapus, **atau** soal yang ada di `questionOrder` beku milik responden itu dan belum dihapus. Responden lain tetap 404.
  3. ID soal dari klien yang bukan UUID → 404 (bukan error 22P02). Berlaku juga untuk reorder dan PUT/DELETE admin.
  4. Urutan beku disimpan dengan `COALESCE(question_order, …) RETURNING`, jadi dua request pertama yang berbarengan memakai urutan yang sama.
  5. `PUT /survey/answers/:id` dan `POST /survey/submit` memeriksa `Origin` setelah guard status.
  6. Versi baru soal mempertahankan label lama bila payload tidak membawa `labels` (aplikasi lama membuatnya NULL).
  7. Konfirmasi hapus/nonaktifkan soal memakai `ConfirmDialog` (AlertDialog shadcn-vue) sebagai pengganti `window.confirm`; teks pesan sama.
- **Dampak:** Data responden baru punya katalog dan urutan soal yang berbeda per orang, sesuai PRD §10. Tes: `survey-api.test.js` (seed acak, soal beku belum dijawab), `question-order.test.js`.

## 2026-12-07 — R6: produk, impor Excel/CSV, dan foto massal

- **Konteks:** R6 memindahkan CRUD produk, upload foto, impor produk/soal, dan foto massal. Beberapa perilaku lama bermasalah: validator `fotoUrl` hanya menerima https sehingga produk berfoto upload (`/uploads/...`) atau placeholder seed tidak bisa disimpan ulang dari form; error transaksi impor mengirim pesan error DB ke klien; foto massal membaca status produk sebelum transaksi.
- **Keputusan:**
  1. `fotoUrl` menerima URL https **atau** path lokal buatan server (`/uploads/<hex>.(jpg|png|webp)`, `/placeholder-product.svg`). Validator impor `foto_url` tetap https saja.
  2. `TRANSACTION_FAILED`, `PREVIEW_FAILED`, `FILE_COPY_FAILED` memakai pesan umum; detail error hanya masuk log (tanpa PII).
  3. Upload satu file (`multer` memori) menegakkan batas ukuran saat stream dibaca. File impor > 5 MB → 400 `PARSE_ERROR` "Ukuran file melebihi batas 5 MB." (pesan lama). Foto massal memakai storage memori berbatas: file > 2 MB tidak ditampung, ditandai `invalid` per file seperti aplikasi lama; file ke-101 → 400 `TOO_MANY_FILES`.
  4. Commit foto massal: salin file temp → `uploads` lebih dulu, lalu transaksi mengunci baris produk (`FOR UPDATE`) dan memutuskan pasang/lewati. File salinan yang dilewati atau gagal dihapus; file lama yang ditimpa dihapus setelah COMMIT. Dua file untuk produk yang sama diproses berurutan.
  5. Upsert impor produk satu query `INSERT … ON CONFLICT (kode) DO UPDATE` (`deleted_at = NULL`; `foto_url` impor hanya dipakai bila produk belum punya foto `/uploads/`). Hitungan baru/diperbarui dari `xmax = 0`.
  6. Router impor (`/products/import/*`, `/products/photos/*`) dipasang sebelum router produk agar tidak tertangkap `/products/:id`.
  7. Rate limit impor memakai kuota `adminUpload` (120/menit) per admin dengan kunci per aksi, sama dengan aplikasi lama.
  8. Tes integrasi dan e2e menyimpan upload di folder temp OS (`survei-v2-test-uploads`, `survei-v2-e2e-uploads`), bukan `backend/uploads`.
  9. Konfirmasi hapus produk memakai `ConfirmDialog`. Konfirmasi mode "all" di halaman impor tidak dipindahkan karena tombolnya memang nonaktif saat ada baris error.
- **Alasan:** Data penelitian dan file foto konsisten walau ada request bersamaan; tidak ada kebocoran detail DB; perilaku yang terlihat admin sama dengan aplikasi lama.
- **Tes:** `admin-products`, `product-import`, `question-import`, `photo-import` (integrasi), `excel-parse`, `sanitize` (unit), `product-form` (frontend), `e2e/admin-products.spec.js` (360 & 1280 px).

## 2026-12-07 — R7: katalog, keranjang, checkout, dan struk

- **Konteks:** R7 memindahkan katalog 70:30, keranjang, checkout, dan struk. Aplikasi lama tidak pernah mengisi `shopping_start_at`, sehingga durasi belanja di ekspor kosong. Di UI lama, beberapa klik "+ Keranjang" yang cepat bisa membuat balasan server yang datang belakangan menimpa state yang lebih baru.
- **Keputusan:**
  1. `shopping_start_at` diisi pada GET katalog pertama (`COALESCE`, tidak ditimpa saat refresh).
  2. Pengurutan string di algoritma katalog membandingkan code unit (bukan `localeCompare`) agar hasilnya sama di semua runtime/locale (PRD §10 determinisme). BR-10 (kategori/kriteria dominan) tetap memakai `localeCompare('id')` seperti aplikasi lama karena hanya untuk tie-break laporan.
  3. Tes katalog perempuan memakai pool tetap 6 produk dominan + 4 non-dominan; tes lama lolos hanya karena produk seed ikut aktif.
  4. Pembaruan keranjang di klien optimistis, tetapi permintaan dijalankan berurutan (antrean). Balasan server hanya dipakai bila tidak ada permintaan yang menunggu; bila gagal, keranjang diambil ulang dari server. Tombol checkout nonaktif selama sinkronisasi.
  5. Kode lanjut tidak diulang di kartu dompet halaman belanja karena header layout responden sudah menampilkannya (dengan tombol salin).
  6. Tombol tutup `Dialog`/`Sheet` shadcn-vue diperbesar ke 44 px dengan label "Tutup" (area sentuh AGENTS §5). Hanya kelas yang diubah.
  7. Warna bintang rating `amber-700` (amber-500 lama 2,14:1 gagal kontras AA).
  8. Angka sisa saldo/total beranimasi ≤ 300 ms (tanpa animasi bila `prefers-reduced-motion`); pembaca layar menerima nilai akhir lewat satu region `aria-live` terpisah.
- **Tes:** `catalog`, `order-dominance` (unit backend), `shop-api` (integrasi: konkurensi keranjang, checkout paralel/idempoten, CSRF, guard status), `cart-state` (unit frontend), `e2e/shopping.spec.js` (jalur penuh laki-laki @360 dan perempuan @1280, saldo kurang @360 & @1280, kontras axe).

## 2026-12-07 — R8: log perilaku klien

- **Konteks:** R8 memindahkan `POST /api/events`, antrean event di klien, dan pencatatan quick view/filter/konfirmasi checkout. Ada dua celah di aplikasi lama. Event `CHECKOUT_CONFIRM_OPEN` terakhir masih di antrean saat checkout, lalu terkirim setelah status menjadi `COMPLETED` dan dibuang server. Durasi quick view tidak dibatasi, sehingga dialog yang terbuka > 30 menit membuat seluruh batch ditolak (400).
- **Keputusan:**
  1. Urutan middleware: guard sesi (semua status) → Origin → rate limit per responden (60/menit) → rate limit per IP (200/menit) → JSON → Zod. Status selain SURVEYING/SHOPPING → 200 `{accepted: 0}` tanpa menyimpan (PRD §9). Tipe server-only dibuang dan dihitung `ignored`.
  2. `productId` yang bukan UUID atau tidak ada di katalog → 422 `PRODUCT_NOT_IN_CATALOG`, satu batch ditolak utuh (sama dengan lama).
  3. Batch disimpan dengan satu `INSERT … SELECT FROM jsonb_array_elements … WITH ORDINALITY ORDER BY ord`, jadi `id` mengikuti urutan batch. `clientTs` dinormalisasi ke ISO sebelum disimpan.
  4. Klien mengirim antrean (`flush`) sebelum memanggil checkout, dengan batas tunggu 1 detik agar jaringan lambat tidak menahan UI.
  5. `durationMs` dibatasi ke 1.800.000 di klien (batas validator server).
  6. Saat halaman disembunyikan, finalizer (`PRODUCT_VIEW_CLOSE`) dijalankan lalu antrean langsung dikirim lewat `sendBeacon`. Versi lama memakai flush yang sedang berjalan bila ada, sehingga event dari finalizer bisa tertinggal di antrean.
  7. Event klien hanya ada di halaman belanja; daftar tipe klien PRD tidak punya event untuk halaman survei.
- **Tes:** `events-api` (integrasi: 401/403/INVALID_BODY, urutan + tipe server dibuang, validasi batch/meta/durasi, katalog, status diabaikan, rate limit, kegagalan SAVEPOINT tidak menggagalkan aksi), `lib/events/client.test.js` (unit: threshold, interval, beacon + finalizer, chunk 50, retry 3×, nonaktif), `e2e/behavior-log.spec.js` (urutan event sampai checkout, beacon saat tab disembunyikan, UI tetap jalan saat `/api/events` diblokir; 360 & 1280 px).

## 2026-12-07 — R9: data responden, ekspor 8 sheet, seed demo, hapus data uji coba

- **Konteks:** R9 memindahkan daftar/detail responden, ekspor XLSX/CSV, `db:seed:demo`, dan zona bahaya. Di ekspor lama ada tiga cacat: kolom `Dibeli` di `Katalog_Ditampilkan` kosong untuk produk yang tidak dibeli, kolom `Kode_Produk` di `Log_Perilaku` selalu kosong, dan nama demo tidak benar-benar diawali karakter berbahaya.
- **Keputusan:**
  1. `Dibeli`, `Dilihat_Detail`, dan `Dominan` selalu berisi `Ya`/`Tidak` (PRD §11). `Kode_Produk` di log diambil dari snapshot katalog, atau dari tabel produk bila snapshot tidak ada.
  2. Ekspor dibaca dalam satu transaksi `REPEATABLE READ READ ONLY` (`withReadSnapshot`), jadi kedelapan sheet konsisten walau ada responden yang checkout di tengah ekspor. Data dialirkan per batch (200 responden / 1.000 event) langsung ke respons.
  3. Kursor keyset event memakai `server_ts::text`, bukan `Date` JS. `Date` hanya presisi milidetik, sedangkan PostgreSQL mikrodetik, sehingga kursor `Date` bisa berputar tanpa henti. Ada tes regresi 2.500 event.
  4. CSV: UTF-8 dengan BOM (agar Excel membaca huruf Indonesia dengan benar), kutip RFC 4180, baris CRLF. Satu sheet per unduhan (`format=csv&sheet=…`). Escaper formula injection sama dengan XLSX.
  5. Di XLSX, karakter CR di awal teks terbaca kembali sebagai LF (normalisasi XML). Awalan `'` tetap ada, jadi sel tetap aman. Tes menerima keduanya.
  6. Data demo ditandai dengan kode lanjut berawalan `DEMO` dan akhiran nama `[DEMO]`. Skrip wajib `--yes` dan hanya jalan di `survei_v2`/`survei_v2_test`. Seed demo hanya menghapus responden berkode `DEMO%` lalu membuat ulang 12 responden (idempoten).
  7. Hapus data uji coba mengunci tabel `respondents` (`EXCLUSIVE`) selama hitung + hapus, agar jumlah di audit log sama dengan yang terhapus. Password salah → 401 `Password admin salah.` (sama dengan aplikasi lama).
  8. Responden pratinjau (`is_preview`) tidak muncul di daftar dan ekspor, tetapi detailnya tetap bisa dibuka lewat URL (diberi lencana "Pratinjau").
  9. Cakupan ekspor bawaan di dashboard adalah "Semua responden" (`scope=all`, sama dengan tombol lama). "Hanya yang selesai" bisa dipilih.
  10. Filter tanggal "Mulai dari/Sampai" dihitung per hari WIB (00:00–23:59:59.999 WIB).
- **Tes:** `admin-export`, `admin-respondents`, `seed-demo` (integrasi), `export-sheets`, `time` (unit), `respondent-format.test.js` (unit frontend), `e2e/admin-respondents.spec.js` (daftar → filter → detail @360 & @1280, kosong/404, unduh XLSX + verifikasi 8 sheet, CSV, zona bahaya, kontras axe).

## 2026-12-07 — Hover tombol utama tidak lagi transparan

- **Konteks:** E2E R9 menemukan kontras hover tombol `default` gagal AA: `hover:bg-primary/90` di atas latar putih menjadi `#3a73ed`, sehingga teks putih hanya 4,32:1. Kegagalan hanya muncul bila kursor masih di atas tombol "+ Keranjang" saat axe berjalan, jadi tes R7 kebetulan lolos.
- **Keputusan:** varian `default` memakai `hover:brightness-90`. Hanya kelas yang diubah. Kontrasnya ±5,2:1 di tema terang dan ±5,3:1 di tema admin (teks gelap di atas pink).
- **Alternatif yang ditolak:** token warna `--primary-hover` baru di dua tema (lebih banyak perubahan untuk hasil yang sama).

## 2026-12-08 — Skill anti-slop untuk tugas UI/UX

- **Konteks:** Pemilik meminta skill anti-slop (`github.com/miqdadbadjuber/anti-slop`, MIT, v4.1.0 commit `aff9f88`) dipasang dan dipakai di setiap tugas UI/UX.
- **Keputusan:** disalin manual ke `.claude/skills/` (lingkup proyek, ikut repo): `antislop`, `antislop-ui`, `antislop-copywriting`, `antislop-human`, `antislop-layoutmobile`, `antislop-code`. Aturan pemakaian ditambahkan di AGENTS.md §5.
- **Alasan:** salinan manual bisa dibaca dulu sebelum dipasang; installer `npx antislop-ai` dan plugin Claude Code menjalankan kode dari internet (CLI, peluncur MCP).
- **Yang tidak disalin:** `antislop-pixel` (alat reproduksi tangkapan layar berbasis belasan skrip Python, tidak relevan), `antislop-human/contrast-mcp.py` (server MCP). `contrast-check.py` disalin karena hanya membaca `SKILL.md` di foldernya sendiri. Pembaruan: ulangi salinan manual dari rilis baru.

## 2026-12-08 — R10: pratinjau responden

- **Konteks:** Pondasi pratinjau (kolom `is_preview`, filter `REAL_RESPONDENT`, registrasi saat survei tutup, helper purge) sudah ada sejak R1–R9; yang belum ada adalah aktivasi, endpoint, dan UI.
- **Keputusan:**
  1. Middleware `attachPreview` dipasang sekali di `/api` (sebelum semua router). `req.preview = true` hanya bila cookie `preview_mode=1` **dan** sesi admin valid. Tanpa cookie pratinjau tidak ada pemeriksaan sesi admin, jadi jalur responden biasa tidak bertambah berat.
  2. `POST /api/admin/preview/start` memasang cookie (HttpOnly, SameSite=Lax, Secure di produksi, 2 jam), menghapus `rid` lama, dan mencatat audit `ADMIN_PREVIEW_START`. Respons berisi `startPath: '/mulai'`; UI memuat ulang halaman penuh agar cache sesi responden lama tidak terbawa.
  3. `POST /api/preview/stop` di luar `/api/admin`, cek Origin, hanya menghapus cookie browser sendiri (tetap sama dengan keputusan aplikasi lama).
  4. `GET /api/admin/preview/respondents` mengembalikan 100 responden pratinjau terbaru (tanpa pagination; data pratinjau memang sedikit dan bisa dihapus kapan saja).
  5. Penanda pratinjau: di bawah 1024 px strip 14 px yang **membuka panel** saat diketuk (bukan langsung keluar), supaya ketukan tak sengaja di tepi layar tidak membuang sesi pratinjau. Warna `foreground`/`background` (kontras maksimum di tema terang) agar jelas bukan bagian UI responden. E2E memeriksa penanda tidak menimpa kontrol apa pun di setiap tahap.
- **Alternatif yang ditolak:** strip yang langsung keluar saat diketuk (rawan salah sentuh); pagination daftar pratinjau (tidak perlu).

## 2026-12-08 — Data diri v2 (pendapatan + PayLater) dan katalog seragam (PRD v1.7)

- **Konteks:** Pemilik memutuskan gender **dihapus total dari skema**, diganti rentang pendapatan dan satu pertanyaan PayLater (6 opsi A–F), dan katalog **sama untuk semua responden** (semua produk aktif; produk penelitian kemungkinan komponen motor).
- **Keputusan:**
  1. Migrasi `002_registration_v2_catalog_uniform.sql`: drop `respondents.gender`, `products.gender_tag` (+ indeks), `order_items.gender_tag`, `product_displays.is_dominant`, `settings.dominant_ratio`, `settings.catalog_size`, tipe `gender`/`gender_tag`; tambah `respondents.pendapatan` dan `respondents.paylater` sebagai `TEXT` + CHECK enam kode. Kolom baru **nullable** agar baris lama tetap sah; kewajiban diisi ditegakkan validator Zod (strict, `gender` ditolak). Snapshot JSONB lama yang memuat `genderTag` dibiarkan apa adanya (data historis).
  2. **Penyimpangan tercatat dari AGENTS §4.8:** data gender responden lama hilang permanen karena drop kolom. Ini keputusan eksplisit pemilik ("Hapus total dari skema"), bukan efek samping.
  3. Kode enum (`LT_1JT`…`GTE_10JT`, `AKTIF_SERING`…`TIDAK_TAHU`) disimpan di DB; ekspor menulis **label teks** agar sheet langsung terbaca peneliti. Label tinggal di `shared/src/constants.js` (satu sumber untuk form, admin, ekspor).
  4. Pendapatan dan PayLater dianggap data pribadi: tidak dikembalikan di respons registrasi, disamarkan di log (`*.pendapatan`, `*.paylater`).
  5. Katalog: `buildCatalog` = semua produk aktif. Urutan kanonik `kode` → `id` **sebelum** pengacakan ber-seed, sehingga hasil tidak bergantung urutan baris dari database (properti yang dulu dijamin `pick.js`). Mode non-acak kini urut `kode` (sebelumnya `id`, yang berupa UUID acak dan tidak bermakna bagi admin). `pick.js`, kuota 70:30, dan setting terkait dihapus.
  6. Produk yang dibuat/diaktifkan setelah katalog responden dibekukan tidak masuk katalognya (konsekuensi BR-07/BR-08). Tes "produk di luar katalog" kini memakai produk susulan seperti itu.
  7. Impor produk: file lama yang masih punya kolom `tag_gender` tetap diterima; kolom diabaikan dan pratinjau menampilkan peringatan "Kolom tag_gender sudah tidak dipakai dan diabaikan."
  8. Form: dua `<select>` native (label terlihat, placeholder nonaktif, ≥ 44 px, ikon chevron dekoratif). Native dipilih karena pemilih bawaan ponsel paling mudah dipakai dan aksesibel tanpa JS tambahan. Tombol kirim aktif setelah keempat field terisi; pesan validasi spesifik muncul saat ditekan (sebelumnya tombol baru aktif bila semua valid, sehingga pengguna tidak tahu apa yang salah). Draft `localStorage` naik ke kunci `v2`; draft v1 diabaikan.
- **Alternatif yang ditolak:** menyembunyikan gender tetapi mempertahankan kolom (pemilik memilih hapus total); kolom enum PostgreSQL untuk pendapatan/PayLater (TEXT + CHECK lebih mudah diubah lewat migrasi berikutnya); komponen dropdown kustom Reka UI (lebih berat, pemilih native lebih baik di ponsel).

## 2026-12-08 — Akses dev dari HP: `pnpm dev:lan` + `APP_EXTRA_ORIGINS`

- **Konteks:** Pemilik ingin mencoba aplikasi dari HP lewat `http://<ip-laptop>:5173`. Vite hanya mendengarkan `localhost`, dan pemeriksaan CSRF hanya menerima satu origin (`APP_URL`), sehingga dari HP semua request mutasi ditolak 403 `CSRF_BLOCKED`.
- **Keputusan:**
  1. Env opsional `APP_EXTRA_ORIGINS` (URL dipisah koma, divalidasi Zod, dinormalkan ke origin). `ALLOWED_ORIGINS = [APP_ORIGIN, ...ekstra]`; pemeriksaan tetap **daftar putih persis**, tanpa wildcard atau pencocokan pola.
  2. `pnpm dev:lan` menjalankan backend seperti biasa dan Vite dengan `--host 0.0.0.0`. `DEV_HOST` di `.env` bisa membuat `pnpm dev` melakukan hal yang sama; bawaannya tetap `localhost`.
  3. Express tetap di `localhost`; HP hanya bicara ke Vite, yang meneruskan `/api` dan `/uploads` lewat proxy. Cookie tidak perlu diubah (`Secure` hanya di produksi, `SameSite=Lax`).
- **Cara pakai:** isi `.env` dengan `APP_EXTRA_ORIGINS="http://<ip-wifi-laptop>:5173"`, lalu jalankan `pnpm dev:lan`. HP harus di Wi-Fi yang sama, Node.js diizinkan di Windows Firewall untuk jaringan Private, dan profil Wi-Fi bertipe Private. Bila IP DHCP berubah, perbarui `.env` lalu jalankan ulang.
- **Catatan:** dalam mode ini semua HP terlihat dengan IP `127.0.0.1` oleh Express (lewat proxy Vite), jadi rate limit registrasi 10/menit dipakai bersama. Ini cukup untuk uji coba; masalah yang sama untuk jaringan kantor ditangani di langkah 3 (rate limit per perangkat). Daftar origin ganda juga berguna di produksi bila server kantor diakses lewat IP dan nama host.
- **Alternatif yang ditolak:** mematikan cek Origin di dev (melemahkan CSRF dan membuat dev berbeda dari produksi); mengganti `APP_URL` ke IP LAN (laptop sendiri lewat `localhost` jadi tertolak).

## 2026-12-08 — Langkah 3: siap jaringan kantor (PRD v1.8)

- **Konteks:** Survei dipakai ribuan orang, mulai di satu perusahaan (satu IP publik lewat NAT, laptop seragam). Dengan aturan lama, karyawan ke-11 yang mendaftar dalam semenit ditolak 429 (limit 10/menit/IP), dan hampir semua responden kantor tertandai `dupFlag` karena hash IP + User-Agent sama.
- **Keputusan:**
  1. Cookie perangkat `sv_device` (16 byte CSPRNG, hex 32, HttpOnly, SameSite=Lax, Secure di produksi, 1 tahun) dipasang hanya pada registrasi dan resume. Nilai rusak/asing diganti. DB menyimpan `device_hash` = SHA-256 ber-salt (`HASH_SALT`), tidak pernah nilai mentah (migrasi `003`).
  2. `dupFlag` = perangkat sama dipakai > 1 responden asli (pratinjau dikecualikan). `ip_hash`/`ua_hash` tetap disimpan untuk audit, tidak dipakai untuk flag.
  3. Rate limit berlapis: per perangkat (registrasi 10/menit, resume 5/menit) + plafon per IP dari env (300/60/5.000 per menit untuk registrasi/resume/event). Limiter dibangun malas (saat pertama dipakai) agar membaca env tervalidasi.
  4. `PG_POOL_MAX` (bawaan 20, 2–200) + `connectionTimeoutMillis` 10 dtk; `/uploads` `max-age=31536000, immutable` (nama file acak, ganti foto = nama baru).
- **Batasan yang diterima:** penyerang yang membuang cookie mendapat perangkat baru di tiap request, jadi yang menahannya hanya plafon per IP. Orang yang sama dengan dua perangkat tidak terdeteksi duplikat; komputer bersama yang dipakai bergantian akan tertandai. `dupFlag` tetap penanda untuk ditinjau, bukan bukti.
- **Alternatif yang ditolak:** menaikkan limit per IP saja (satu sumber bisa membanjiri tanpa batas ketat); fingerprint browser (rapuh, isu privasi); limiter Redis (belum perlu untuk satu instance; abstraksi `rate-limiter-flexible` memungkinkan pindah nanti).

## 2026-12-08 — Langkah 4: instrumen 60 soal, jenis soal, bagian, survei per halaman (PRD v1.9)

- **Konteks:** Pemilik mengirim instrumen asli (PDF, 60 soal: 40 Likert, 20 pilihan ganda A–F, 6 bagian, kode `V01_1`…`V20_3`) dan memilih survei per halaman "per bagian + batas N". Opsi "lain" (F) harus memunculkan isian teks wajib (maks 200).
- **Keputusan:**
  1. Migrasi `004`: `questions.type` (`LIKERT`/`CHOICE`), `section`, `options` JSONB, `other_option`, dengan CHECK konsistensi (Likert tanpa opsi; pilihan 2–6 opsi, `other_option` ≤ jumlah opsi); `answers.other_text`; `settings.pagination_mode` (`SECTION`/`FIXED`) + `questions_per_page` (5/10/15).
  2. Nilai jawaban tetap satu kolom integer 1–6 (CHECK lama tidak diubah): pilihan ganda = nomor opsi. Konsekuensi: maksimal 6 opsi; lebih dari itu butuh migrasi baru.
  3. Susunan halaman = fungsi murni bersama `shared/src/survey-pages.js` (`buildPages`, `isAnswerComplete`), dipakai klien untuk halaman/progres dan server untuk syarat submit, sehingga definisi "lengkap" sama di kedua sisi. Bagian lebih panjang dari N dipecah **rata** (15 → 8 + 7), bukan 10 + 5, agar halaman tidak timpang.
  4. Acak urutan soal kini di dalam tiap bagian dengan seed `seed + indeks bagian`; daftar dengan satu bagian (atau tanpa bagian) memakai jalur lama persis, sehingga urutan beku responden lama tetap bisa direproduksi.
  5. Autosave isian "lain": jeda 600 ms, langsung saat blur/pindah halaman. Klien menjaga satu permintaan per soal dan menggabungkan perubahan berikutnya, agar urutan tiba di server sesuai urutan ketik (jawaban terakhir menang). Autosave boleh menyimpan opsi "lain" tanpa teks; submit menolaknya (`INCOMPLETE_SURVEY`).
  6. Halaman aktif di `sessionStorage` hanya petunjuk: dibatasi ke halaman pertama yang belum lengkap menurut jawaban server, jadi tidak bisa dipakai melompati soal.
  7. Versi soal (FR-A-12) juga dibuat saat jenis, opsi, atau opsi "lain" berubah; aturan ada di `shared/src/question-version.js` (dipakai form admin dan impor). Mengubah bagian saja diperbarui di tempat.
  8. Ekspor: `Jawaban_Likert` → `Jawaban_Survei`; pilihan ganda ditulis huruf, `Soal_<kode>_Lain` hanya untuk kode yang punya opsi "lain". Tetap 8 sheet.
  9. Seed = instrumen 60 soal dari `backend/db/lib/instrument-60.js`, dibangkitkan dengan parser dari teks PDF (bukan diketik ulang). Judul bagian memakai titik dua ("Bagian A: Persepsi Produk dan Harga") menggantikan "--" di PDF, karena teks yang tampil ke responden tidak memakai em dash. 10 soal dummy lama dipindah ke fixture tes integrasi (`question-fixtures.js`) karena tes mekanika (attention check Q09) bergantung padanya.
  10. `docs/instrumen/kuesioner-60.md` + `.xlsx` (format template impor) dibangkitkan dengan `pnpm instrumen:docs`. Ada tes integrasi yang memastikan `.xlsx` lolos pratinjau impor tanpa error.
  11. Perbaikan yang ditemukan di jalan: form admin dulu hanya mengirim label 1 dan 6, sehingga label 2–5 hilang saat soal disunting. Kini label lain ikut dikirim. Seed soal tanpa label kini menyimpan SQL `NULL`, bukan JSON `null`.
  12. Bug ekspor CSV yang muncul sesekali di tes penuh: sink mencatat "buffer penuh" saat menulis, lalu `flush()` menunggu `drain` setelah query DB berikutnya. Bila `drain` sudah lewat di sela itu, ekspor menggantung dan menahan transaksi baca (pembersihan tes ikut menggantung). Kini `flush()` membaca `res.writableNeedDrain` saat itu juga; ada tes unit untuk kasus ini (`export-writer.test.js`).
- **Catatan terbuka (dicatat di PRD §20):** penyaringan responden tanpa pengalaman live shopping belum diputuskan. Instrumen tidak punya attention check, sehingga `attentionPassed` kosong kecuali admin menambahkan soal pengecekan.
- **Alternatif yang ditolak:** kolom jawaban terpisah untuk pilihan ganda (memecah ekspor dan CHECK; nomor opsi cukup); satu soal per layar (lebih lambat untuk 60 soal); validasi halaman hanya di klien (server tetap sumber kebenaran lewat submit).

## 2026-12-08 — Langkah 5: gambar soal opsional (PRD v1.10)

- **Konteks:** Pemilik ingin soal bisa memakai gambar (mis. foto rak/label diskon) sebagai stimulus, termasuk unggah massal seperti foto produk.
- **Keputusan:**
  1. Migrasi `005`: `questions.image_url` (CHECK pola `/uploads/<hex>.<jpg|png|webp>`, sama dengan nama acak pipeline foto) + `image_alt` VARCHAR(200). Satu gambar per soal.
  2. Gambar diperlakukan sebagai **bagian stimulus**: unggah/ganti/lepas pada soal berjawaban membuat versi baru, sehingga jawaban lama tetap tertaut ke versi yang menampilkan gambar lama. Teks alternatif saja diperbarui di tempat (seperti bagian). Versi baru karena teks berubah (form maupun impor Excel) membawa gambar dan alt versi lama.
  3. File lama dihapus hanya bila `count(*)` baris soal yang memakainya = 0 (indeks parsial `idx_questions_image_url`). Soal terhapus (soft delete) tetap memegang filenya.
  4. Unggah tunggal langsung diproses server (bukan menunggu tombol Simpan), seperti foto produk; form berpindah ke ID versi baru bila server membuat versi.
  5. Unggah massal memakai ulang pipeline foto produk (folder sementara per token, normalisasi sharp, salin dengan nama acak baru). Saat commit soal dicari ulang lewat kode dengan `FOR UPDATE`, karena ID dari pratinjau bisa sudah menjadi versi lama. Kode ganda dalam satu unggahan ditolak di pratinjau. Halaman frontend memakai komponen bersama `BulkImageImport.vue` (diekstrak dari halaman foto produk; teks produk tidak berubah).
  6. Tampilan responden: bingkai 4:3 terkunci + `object-fit: contain` (stimulus utuh, tidak memotong label harga), `loading="lazy"`, alt bawaan "Gambar untuk soal N" bila admin tidak mengisi, pesan pengganti bila gagal dimuat.
  7. Ekspor `Kamus_Soal` + `Gambar` (path) dan `Gambar_Alt`; tetap 8 sheet.
- **Perbaikan yang ditemukan di jalan:** grid pratinjau foto massal melebar sampai 475 px di layar 360 px karena item grid dengan teks `truncate` tidak punya `min-w-0`. Diperbaiki di komponen bersama; e2e kini memeriksa tidak ada geser horizontal.
- **Alternatif yang ditolak:** menyimpan gambar sebagai snapshot di tiap jawaban (duplikasi besar; versi soal sudah cukup); mengunci gambar soal berjawaban (admin tidak bisa memperbaiki gambar salah); memotong gambar ke rasio tetap (`cover`) karena bisa menghilangkan bagian stimulus.

## 2026-12-08 — Langkah 6: R11 uji beban + hardening (PRD v1.11)

- **Konteks:** Target R11: 500 responden dari satu IP kantor tanpa 5xx, p95 < 500 ms; hardening akhir (rate limit menyeluruh, aksesibilitas axe, env aman).
- **Keputusan:**
  1. **Uji beban `pnpm loadtest`** (`scripts/loadtest.js`) memakai driver responden virtual buatan sendiri (Node `fetch`, tanpa dependensi). Tiap pengguna: daftar (tersebar dalam `--register-window` dtk) → ambil survei → autosave jawaban dengan jeda berdistribusi eksponensial, 1 GET per 5 PUT, total ±`--rate` permintaan/dtk. Server dinyalakan skrip sendiri terhadap **DB uji** (`assertSafeTestDatabase`), data uji dibersihkan setelahnya.
  2. **autocannon ditolak** (tidak jadi dipasang): koneksinya serentak dalam ledakan sinkron (`overallRate`), tidak bisa memodelkan alur per responden (cookie sesi per pengguna, header `set-cookie` peka huruf), sehingga hasilnya mengukur antrean buatan, bukan pola survei nyata.
  3. Hasil di laptop pengembang (2 core/4 thread, PG lokal): model bawaan **LULUS** (p95 daftar 59 ms, GET 21 ms, PUT 18 ms, 0 5xx). Ledakan ekstrem `--register-window 0` (500 daftar dalam 0 dtk): semua 201, p95 2,5 dtk. `--rate 600`: ±415 req/dtk tercapai, p95 0,5–0,7 dtk, 0 5xx. Hambatan = CPU bersama Node+PG; pool 40 justru lebih lambat daripada 20.
  4. `touchLastActive` hanya menulis bila `last_active_at` kosong atau > 1 menit lalu (mengurangi tulis baris responden per autosave; presisi menit cukup untuk analisis durasi).
  5. **`respondentWrite` 300/menit per responden** (autosave, submit, keranjang, checkout): pengisian manusia jauh di bawahnya (60 soal), tetapi klien berulah tertahan sebelum membebani DB. Kunci = id responden, bukan IP (aman untuk NAT kantor).
  6. **`HASH_SALT` wajib** (min. 16 karakter, tolak placeholder `ganti-dengan…`): salt kosong/contoh membuat hash IP/UA bisa ditebak. Server gagal menyala dengan pesan jelas.
  7. `/assets` hasil build di-cache `max-age=1 tahun, immutable` (nama berisi hash Vite), `fallthrough:false` agar aset hilang = 404, bukan HTML SPA.
  8. **Aksesibilitas:** `@axe-core/playwright` (sudah dependensi) dipakai di `e2e/a11y.spec.js` untuk semua halaman responden & admin @360/@1280 (tag WCAG 2.0/2.1 A+AA). Temuan diperbaiki: tombol ciutkan sidebar namanya kini memuat teks tampak "SurveiKonsumen" (label-in-name); tabel geser horizontal dibungkus `ScrollRegion` (`role="region"` berlabel, `tabindex="0"`) agar bisa digulir keyboard.
  9. **Panduan deploy produksi ditunda** atas permintaan pemilik; README memuat backup `pg_dump`. Catatan untuk nanti: produksi wajib HTTPS (cookie `Secure`, CSP `upgrade-insecure-requests`) dan **satu proses Node** (rate limiter & token impor di memori).
- **Bug yang ditemukan e2e:** `express.static` dengan `fallthrough:false` (aset `/assets` dan `/uploads`) mengoper 404 ke `errorHandler`, yang mengubahnya menjadi 500 + log `unhandled`. `errorHandler` kini meneruskan status 4xx dari galat middleware (pesan asli tetap tidak dikirim). Tes integrasi `/uploads` nama sah tapi file tidak ada = 404.
- **Tidak dikerjakan:** Lighthouse (butuh Chrome DevTools/CI; LCP belum diukur); paritas dengan aplikasi lama (tidak relevan, aplikasi lama tidak dipakai lagi).
- **Alternatif yang ditolak:** rate limit tulis per IP (menghukum kantor NAT); limiter berbasis Redis (belum perlu untuk satu proses).

## 2026-12-08 — Judul bagian disembunyikan dari responden (PRD v1.12)

- **Konteks:** Setelah instrumen 60 soal diimpor, pemilik meminta judul seperti "Bagian A: Persepsi Produk dan Harga" tidak tampil di halaman survei responden.
- **Keputusan:** Heading bagian dan penanda "(lanjutan)" dihapus dari `SurveyPage.vue`; `section`/`sectionContinues` dihapus dari `useSurveyPages`. Bagian tetap dipakai `buildPages` (mode `SECTION`), tetap tampil di admin, dan tetap diekspor. Sebagai pengganti target fokus setelah ganti halaman, dipasang heading `sr-only` "Soal di halaman ini" (nomor halaman sudah diumumkan `aria-live` di `SurveyProgress`, jadi teksnya sengaja tidak menduplikasi "Halaman x dari y").
- **Alternatif yang ditolak:** menghapus kolom/data bagian (dibutuhkan untuk pembagian halaman dan analisis); menyembunyikan lewat pengaturan admin (tidak diminta).

## 2026-12-08 — Admin desktop dipadatkan ke skala 75%

- **Konteks:** Pemilik repo meminta tampilan admin sepadat zoom browser 75% (mock `mock/admin-dashboard-75.html`).
- **Keputusan:** `html:has(.theme-retrowave) { font-size: 12px }` pada lebar >= 768 px di `admin-retrowave.css` (sejak v1.13: `.theme-admin` di `admin-theme.css`). Token `min-h-touch`/`min-w-touch` diubah dari `44px` ke `2.75rem` agar ikut skala.
- **Alasan:** Seluruh ukuran Tailwind berbasis rem, jadi satu aturan root memadatkan semua halaman admin (termasuk dialog yang di-teleport ke body). `:has()` membatasi efeknya hanya selama layout admin terpasang; halaman responden tetap 16 px dan `2.75rem` tetap 44 px di sana.
- **Dampak/Alternatif yang ditolak:** Target klik admin desktop menjadi 33 px (desktop memakai mouse; HP tetap 16 px root sehingga >= 44 px). Judul admin menjadi 27 px di desktop. `zoom: 0.75` ditolak karena mengacaukan koordinat posisi popover Reka UI. Utilitas arbitrer berbasis px (mis. `text-[11px]`, `min-w-[900px]`) tidak ikut mengecil.

## 2026-12-08 — Tema admin "kertas & tinta" (terang + gelap), header admin (PRD v1.13)

- **Konteks:** Pemilik meminta tampilan admin terasa modern dan tidak terlihat AI-generated, dengan UX dipertahankan, lalu meminta tombol tema gelap/terang dan tombol Keluar di header. Tema RetroWave (gradien pink-ungu, glow, judul Bebas Neue kapital) ditandai skill antislop sebagai pola slop (R-01, R-06, R-13); pemilik memilih membuangnya (opsi "Terang, tenang").
- **Keputusan:**
  1. `styles/admin-retrowave.css` diganti `styles/admin-theme.css` dengan kelas `.theme-admin` dan `data-theme="light|dark"`. Palet: kertas `#F6F5F1`, tinta `#1D1B18`, aksen `#0E6B5C` (gelap: `#161513` / `#4FB8A2`), token `--sidebar-*` untuk sidebar tinta di kedua mode. Semua pasangan dihitung dengan rumus WCAG: teks >= 5:1, batas input >= 3:1.
  2. Font admin = Plus Jakarta Sans (sudah dimuat global, typeface buatan Indonesia); `@fontsource/poppins` dan `@fontsource/bebas-neue` dihapus. Angka admin memakai `tabular-nums`.
  3. Varian tombol `neon`, `bg-neon`, dan `shadow-glow-*` dihapus. Panel admin datar (`rounded-xl`, tanpa bayangan); bayangan hanya untuk menu bawah HP dan popup yang melayang.
  4. `AdminHeader.vue` (sticky, semua ukuran layar): tombol tema (teks = tema tujuan, nama aksesibel "Ganti ke tema gelap/terang") dan tombol Keluar. Keluar dihapus dari sidebar dan popup Akun; Akun di menu bawah HP menjadi tautan langsung.
  5. Tema disimpan di cookie `admin_theme` (pola sama dengan `admin_sidebar`; nilai di luar `light|dark` diabaikan). Tanpa cookie, ikut `prefers-color-scheme`.
  6. Sidebar: label grup "Kelola"/"Sistem" (urutan menu tetap), penanda aktif = latar + tebal + garis aksen kiri yang tetap terlihat saat sidebar diciutkan.
  7. Dashboard: satu fokus (responden selesai dari total + bilah progres), fakta pendukung, status per kategori berlabel Indonesia, lalu panel ekspor. Label "Rata-rata durasi (dtk)" diperbaiki (nilainya menit). `StatCard.vue` dihapus.
- **Alasan:** Admin adalah alat kerja peneliti untuk sesi panjang membaca tabel; latar kertas + tinta tenang dan selaras dengan tampilan responden yang dipratinjau. Dial antislop: ENERGY 1 / RHYTHM 2 / MOTION 1.
- **Dampak/Alternatif yang ditolak:** RetroWave diredam (tetap navy + pink) ditolak pemilik. Toggle berupa menu/select ditolak (pemilik minta tombol saja). `localStorage` untuk tema ditolak demi konsistensi dengan cookie sidebar. Skala admin desktop 75% tetap.

## 2026-12-08 — Ongkir per produk (PRD v1.14)

- **Konteks:** Simulasi belanja belum punya ongkir, sehingga semua produk diam-diam gratis ongkir tanpa keterangan. Pemilik meminta ongkir per produk yang diatur admin, masuk template impor, dan ikut dihitung ke saldo; produk lama awalnya Rp0.
- **Keputusan:**
  1. Kolom `products.ongkir` (integer ≥ 0, default 0), `order_items.ongkir`, `orders.total_ongkir` lewat migrasi `006_product_shipping.sql`. `ongkir = 0` berarti gratis ongkir; tidak ada kolom boolean terpisah (sakelar di form admin hanya mengisi 0).
  2. Ongkir ditagih **sekali per baris produk** berapa pun qty. Aturan hitung ada di satu fungsi `shared/src/cart-totals.js` yang dipakai server (validasi BR-03 di transaksi + `lockRespondent`) dan klien (tampilan optimistis).
  3. `total_belanja` tetap berarti total bayar (barang + ongkir) agar CHECK `sisa_saldo = saldo_awal - total_belanja` tidak berubah; `total_ongkir` menyimpan bagian ongkir.
  4. Ongkir ikut dibekukan di `product_displays.snapshot`. Snapshot lama tanpa field `ongkir` dibaca 0 (memang itu yang dilihat responden); nilai tidak valid melempar error.
  5. Impor: kolom `ongkir` opsional, kosong = 0. Ekspor menambah `Total_Ongkir`, `Ongkir` di Detail_Item, Katalog_Ditampilkan, dan Kamus_Produk.
- **Alasan:** Sesuai jawaban pemilik ("ikut dihitung", "admin per produk, awal Rp0"). Sekali per produk meniru belanja dari toko berbeda dan menjaga ongkir tidak membengkak saat qty naik.
- **Dampak/Alternatif yang ditolak:** Ongkir per unit (membuat qty besar tak wajar); ongkir per order/flat (tidak bisa dibedakan per produk); kolom `gratis_ongkir` boolean (redundan dengan 0). Indeks kolom ekspor bergeser; skrip analisis yang membaca posisi kolom perlu menyesuaikan.

## 2026-12-08 — Dashboard analitik admin (PRD v1.15)

- **Konteks:** Pemilik meminta saran tampilan tambahan untuk dashboard admin dan memilih keempat usulan: responden per hari, corong tahap, kualitas data, ringkasan belanja (sebelumnya backlog PRD §20 #7). Grafik dibuat sendiri dengan SVG/CSS.
- **Keputusan:**
  1. SQL baru di `backend/src/repositories/dashboard.repo.js`; `GET /api/admin/stats` menerima `days=14|30` (Zod strict, default 14) dan menambah `daily`, `funnel`, `quality`; ringkasan belanja di endpoint terpisah `GET /api/admin/stats/shopping` agar kartu utama tidak menunggu kueri belanja.
  2. Hari dihitung per tanggal Asia/Jakarta (`generate_series`), hari kosong = 0.
  3. "Mengisi keranjang" = punya baris `cart_items` atau sudah punya order (keranjang dikosongkan saat checkout).
  4. "Terlalu cepat" = durasi selesai < 50% median durasi responden selesai (`SPEEDER_RATIO` di `shared/src/constants.js`). Hanya penanda di dashboard, tidak mengubah data atau ekspor.
  5. Peluang dibeli gratis ongkir vs berongkir = jumlah (responden, produk) yang dibeli ÷ jumlah kali produk tampil, memakai ongkir di snapshot katalog (snapshot lama tanpa ongkir = 0).
  6. Grafik harian: kolom (daftar) + garis bertitik (selesai) pada satu sumbu, tooltip mengikuti pointer, tabel `sr-only`. Lebar SVG mengikuti kontainer (ResizeObserver) agar teks sumbu tetap 11 px di HP. Warna grafik `--chart-registered`/`--chart-completed` di `admin-theme.css`, terang `#C0873A`/`#00846C` dan gelap `#B98B48`/`#3FA892`, lolos `validate_palette.js` (skill dataviz) terhadap kartu masing-masing tema.
  7. Label kriteria untuk tampilan di `PRODUCT_CRITERIA_LABEL` (kode tetap dipakai di DB dan ekspor).
- **Alasan:** Tanpa dependensi grafik baru (bundle admin tetap ringan, tema terang/gelap cukup lewat variabel CSS); semua angka dari data yang sudah ada, tanpa migrasi.
- **Dampak/Alternatif yang ditolak:** Chart.js/ECharts (dependensi 60–300 KB, perlu penyesuaian tema); warna aksen `--primary` untuk grafik (gagal ambang kroma validator di tema terang); abu-abu untuk seri "Daftar" (gagal kroma, terbaca seperti nonaktif). Rata-rata per pendapatan/PayLater hanya deskriptif; uji statistik tetap di luar aplikasi lewat ekspor.

## 2026-12-08 — Pratinjau dengan titik mulai (PRD v1.16)

- **Konteks:** Pratinjau admin selalu mulai dari isi data diri, sehingga mengecek survei atau simulasi belanja harus mengulang tahap sebelumnya. Pemilik meminta bisa langsung masuk ke tahap yang diinginkan.
- **Keputusan:**
  1. `POST /api/admin/preview/start` menerima `stage` (`START` | `SURVEY` | `SHOP`, default `START`, Zod strict). Pilihan di `/admin/pratinjau` berupa radiogroup tiga kartu + satu tombol "Mulai pratinjau".
  2. `SURVEY`/`SHOP`: server memanggil `register()` yang sama dengan responden biasa (`isPreview = true`, perangkat acak baru) memakai `PREVIEW_PROFILE` tetap di `shared/src/constants.js`, lalu mengganti cookie `rid` dengan sesi baru.
  3. `SHOP`: `skipSurveyForPreview()` memakai transisi `completeSurvey` yang sama dengan submit survei (saldo awal dari Pengaturan, event `STAGE_COMPLETE`/`STAGE_ENTER`, `meta.previewSkip`), `attention_passed = null`, tanpa jawaban. Fungsi ini menolak responden yang bukan pratinjau.
  4. Audit `ADMIN_PREVIEW_START` mencatat `{ stage }`.
- **Alasan:** Pilihan pemilik: tiga titik mulai, data diri otomatis tetap, survei dari halaman 1. Memakai alur dan halaman asli (FR-A-50) sehingga yang dicek sama dengan yang dialami responden.
- **Dampak/Alternatif yang ditolak:** Titik mulai Struk (butuh order contoh otomatis), memilih halaman survei tertentu (butuh jawaban contoh), dan memilih profil pendapatan/PayLater sendiri tidak dikerjakan. Data pratinjau tetap dikecualikan dari dashboard, daftar, ekspor, dan duplikat.

## 2026-12-09 — Lupa password admin lewat email dan beberapa admin setara (PRD v1.17)

- **Konteks:** Hanya ada satu akun admin hasil seed dan tidak ada cara memulihkan password yang lupa. Pemilik meminta tautan "Lupa password?" yang mengirim link ke email, serta menu untuk melihat dan menambah akun yang bisa masuk `/admin`. PRD §2.2/§20 menunda "multi-admin dengan peran berbeda"; pemilik memilih **semua admin setara** (tanpa peran), akun baru dibuat dari menu admin dengan email bebas (tidak harus asli) dan password sementara, dan email via **SMTP umum**.
- **Keputusan:**
  1. Dependensi kecil baru `nodemailer` (backend) untuk SMTP apa saja (Gmail App Password, Brevo, Mailtrap, hosting). Env opsional `SMTP_HOST/PORT/SECURE/USER/PASS`, `MAIL_FROM`; string kosong = tidak diisi. Tanpa `SMTP_HOST`: link dicetak ke log di luar produksi, error di produksi. Di `NODE_ENV=test` tidak pernah mengirim keluar; tes memakai outbox memori (`setMailerForTesting`).
  2. Token reset 32 byte `base64url`, DB hanya menyimpan SHA-256 (`admin_password_resets`), 30 menit, sekali pakai, token lama dibatalkan saat minta baru. Respons lupa password selalu `{ ok: true }` dan email dikirim di latar belakang agar waktu respons tidak membocorkan akun terdaftar.
  3. Pencabutan sesi JWT lewat `admin_users.session_version` yang ikut di token (`ver`) dan dicek `requireAdmin`. Token lama tanpa `ver` ditolak (admin login ulang sekali setelah deploy). Ganti password sendiri juga menaikkan versi; perangkat yang mengganti menerima cookie baru.
  4. Akun admin tidak dihapus, hanya `is_active = false`, agar `audit_logs.actor` (email) tetap terlacak. Admin tidak bisa menonaktifkan/mengatur password akunnya sendiri dari menu ini; admin aktif terakhir dikunci dengan `SELECT … FOR UPDATE` atas semua baris aktif.
  5. "Atur password sementara" oleh admin lain sebagai jalur pemulihan akun beremail palsu (tidak bisa lupa password).
  6. Halaman di bawah menu **Akun** (`/admin/akun` dan `/admin/akun/akses`, dua tab di atas halaman) agar menu bawah tetap 7 ikon di 360 px dan Akun tetap langsung membuka halaman. Rute rencana awal `/admin/pengguna` diganti agar penanda menu Akun aktif di kedua halaman.
  7. Akun nonaktif yang login dengan password benar mendapat pesan "sudah dinonaktifkan" (dicek setelah password cocok, jadi tidak membocorkan status ke penebak).
  8. Tidak ada kode error baru: `INVALID_TOKEN` (400), `CONFLICT` (409), `RATE_LIMITED`, `VALIDATION_ERROR`, `NOT_FOUND`.
- **Alasan:** Mengikuti jawaban pemilik; memakai pola yang sudah ada (bcrypt cost 12, rate-limiter-flexible, audit log, Zod strict, `withTransaction`).
- **Dampak/Alternatif yang ditolak:** Peran Pemilik vs Admin (ditolak pemilik); undangan via email untuk akun baru (pemilik ingin email tidak harus asli); hapus permanen akun (merusak jejak audit); tabel sesi di server (perubahan lebih besar dari `session_version`). Penonaktifan dan reset memaksa semua sesi akun itu keluar.

## 2026-12-09 — Merapikan tampilan responden (mock `mock/responden-rapi.html`)

- **Konteks:** Tampilan responden sudah berfungsi tetapi belum rapi: lebar header tidak sama dengan halaman belanja, chip kode lanjut terlalu tinggi, bilah progres survei menempel dengan celah, saldo pecah dua baris di 360 px, warna hover tertinggal setelah diketuk di HP, dan semua elemen membulat 16 px dengan bayangan. Pemilik menyetujui mock `mock/responden-rapi.html` beserta empat tambahan: teks tombol baru, bilah keranjang di bawah layar HP, teks "Pilihan Anda" pada Likert, dan tinggi kotak saldo seperti di mock.
- **Keputusan:**
  1. Token tema responden: `--radius` 0,75rem, `--surface` (latar halaman abu sangat muda) untuk kartu putih tanpa bayangan, `--muted-foreground` digelapkan ke 216 14% 42% agar tetap 4,5:1 di atas `--surface`/`--muted`. Varian tombol `lg` memakai radius bersama (sebelumnya `rounded-xl`); admin tidak memakai `lg` dan memakai token sendiri di `.theme-admin`.
  2. `future.hoverOnlyWhenSupported` di Tailwind: semua `hover:` hanya aktif di perangkat yang punya hover (berlaku juga untuk admin; di desktop tidak ada perubahan).
  3. Komponen `StepRail` (Data diri → Survei → Belanja) menggantikan teks "Langkah X dari 3" di header semua tahap; header responden tinggi tetap 56 px dan selebar konten halaman, bilah progres survei menempel di `top-14`.
  4. Belanja: sisa saldo jadi angka utama dengan meter "Terpakai … dari …" (test id `total-belanja` pindah ke angka terpakai), kategori digeser horizontal di HP, kartu produk tanpa bayangan dengan tombol "Tambah"/"Tambah lagi (n)", bilah "Lihat keranjang" di bawah layar HP (< 768 px) saat keranjang berisi. Tombol keranjang di atas tetap ber-`aria-label` "Keranjang, n barang".
  5. Teks: "Simpan dan lanjut", "Data tersimpan", "Halaman berikutnya", "Selesaikan pembelian", judul survei "Halo, {nama depan}", struk "Terima kasih, {nama depan}". Tes e2e disesuaikan.
- **Alasan:** Mengikuti mock yang disetujui pemilik; perubahan hanya tampilan. Data, aturan bisnis, dan endpoint tidak berubah (saldo, harga, dan katalog tetap dari server).
- **Dampak/Alternatif yang ditolak:** Bilah saldo yang menyusut saat digulir tidak dikerjakan (tinggi mengikuti mock). Dropdown PayLater tetap `<select>` bawaan (tidak diubah jadi daftar radio) agar alur data diri yang sudah teruji tidak berubah.

## 2026-12-09 — Jenis kelamin responden kembali dikumpulkan (PRD v1.18)

- **Konteks:** Pemilik mendapat arahan baru: tampilan responden harus kembali memuat jenis kelamin untuk kebutuhan data penelitian. Keputusan 2026-12-08 (PRD v1.7) sebelumnya menghapus gender dari skema. Pemilik menjawab tiga pilihan: opsi Laki-laki / Perempuan, kolom ekspor setelah Usia, dan tampil di detail responden, filter, serta grafik dashboard.
- **Keputusan:**
  1. Migrasi `008_respondent_gender.sql`: `respondents.gender TEXT` + CHECK (`LAKI_LAKI`, `PEREMPUAN`), **nullable**. Mengikuti pola `paylater`/`pendapatan` (migrasi 002): baris lama tetap sah, kewajiban diisi ditegakkan validator Zod strict. Migrasi lama tidak diedit.
  2. **Data gender sebelum v1.7 tidak dipulihkan** (hilang permanen sejak migrasi 002, lihat entri 2026-12-08). Responden yang mendaftar sebelum v1.18 berisi NULL; ekspor menulis sel kosong, dashboard menampilkannya sebagai "Tidak diisi".
  3. Yang kembali hanya jenis kelamin **responden**. `products.gender_tag`, produk dominan, dan kuota katalog tidak kembali: katalog tetap seragam (v1.7).
  4. Form: `<select>` native "Jenis kelamin" tepat setelah tanggal lahir, memakai `RegistrationSelect` yang sama dengan pendapatan dan PayLater (label terlihat, tinggi ≥ 44 px). Dua opsi sebenarnya bisa berupa radio, tetapi satu komponen yang sama menjaga tampilan, aksesibilitas, dan tes e2e seragam. Kunci draft `localStorage` tetap `v2`: draft lama tanpa gender terbaca dengan gender kosong.
  5. Ekspor `Data_Responden`: kolom `Jenis_Kelamin` disisipkan tepat setelah `Usia` sesuai permintaan pemilik, sehingga kolom sesudahnya bergeser satu. Skrip analisis yang membaca kolom berdasarkan posisi (bukan nama header) perlu disesuaikan.
  6. Privasi: `gender` disamarkan di log (`*.gender`), tidak dikembalikan di respons registrasi (FR-R-07).
  7. Admin: filter `gender` pada daftar responden (daftar putih Zod enum, parameter SQL), baris "Jenis kelamin" di detail, dan `byGender` pada `GET /api/admin/stats/shopping` (`spendBy` dengan kolom dari daftar putih).
- **Alasan:** Kebutuhan analisis penelitian (arahan pemilik). Pola yang sama dengan field profil lain menjaga perubahan kecil dan teruji.
- **Dampak/Alternatif yang ditolak:** Opsi ketiga "Tidak ingin menyebut" (ditolak pemilik, hanya dua nilai). Kolom ekspor di akhir sheet agar posisi kolom lama tidak bergeser (ditolak pemilik, memilih setelah Usia). Mengembalikan enum PostgreSQL `gender` seperti `001_init.sql` (TEXT + CHECK lebih mudah diubah lewat migrasi berikutnya, konsisten dengan `paylater`).

## 2026-12-09 — Profil kecenderungan belanja dari 60 soal (PRD v1.19)

- **Konteks:** Pemilik ingin jawaban 60 soal menjadi keluaran bermakna (tipe pembeli per responden dan diagram persen per jenis kelamin, pendapatan, usia di dashboard), berpondasi 20 jurnal di `docs/SURVEI PERILAKU KONSUMEN`. Jurnal memberi struktur konstruk dan ambang mutu, bukan rumus skor baku. Pemilik menyetujui: aturan disusun pengembang, kelompok usia <20/20-24/25-29/30-39/40+, tahap pertama detail responden + dashboard (ekspor Excel ditunda).
- **Keputusan:**
  1. Skor dihitung **saat dibaca** dari jawaban mentah (fungsi murni di `shared/src/profile/`), tanpa migrasi atau kolom baru. Konfigurasi berversi (`PROFILE_CONFIG_VERSION`).
  2. Skor variabel = rata-rata 2 butir Likert diskalakan 0-100; enam kecenderungan = rata-rata variabel penyusun; tingkat memakai sepertiga skala; tipe utama = skor tertinggi, "Campuran" bila selisih < 5 poin. Pilihan ganda gaya keputusan (10 soal) hanya penanda konsistensi, 10 soal lain ditampilkan sebagai prioritas.
  3. **Tidak ada balik skor**: tidak ada butir berarah terbalik pada instrumen. `questions.is_reverse_coded` tetap dihormati bila admin menandainya; data mentah tidak pernah diubah (AGENTS §4.9).
  4. Dashboard mengecualikan respons bermasalah (duplikat, gagal cek perhatian, terlalu cepat) secara default; mutu skala (Cronbach α) tampil mulai 30 responden dengan ambang 0,7.
  5. Seed demo memberi tiap responden demo "persona" kecenderungan bergilir agar tipe pembeli bervariasi.
- **Alasan:** Tanpa migrasi, tidak ada data historis yang perlu dimigrasi dan aturan bisa direvisi lalu berlaku untuk seluruh data lama. Fungsi murni mudah diuji.
- **Dampak/Alternatif yang ditolak:** **Bobot, ambang tingkat, selisih 5 poin, pemetaan variabel ke kecenderungan, dan tabel pilihan ke tag adalah interpretasi pengembang, bukan temuan jurnal; peneliti perlu meninjau `docs/instrumen/pemetaan-konstruk.md`.** Dengan hanya 2 butir skala per variabel, reliabilitas rendah wajar (karena itu ada panel mutu skala). Skor mencerminkan sikap yang dilaporkan sendiri pada skenario, bukan perilaku. Ditolak: menyimpan skor di tabel (menyulitkan revisi aturan), pustaka grafik baru (AGENTS §9), kolom ekspor baru sekarang.

## 2026-12-09 — Hapus responden terpilih (PRD v1.20)

- **Konteks:** "Hapus data uji coba" di Zona bahaya hanya bisa menghapus semua responden. Pemilik ingin memilih responden yang dihapus. AGENTS §4.8 membatasi penghapusan data penelitian pada fitur berpengaman (HAPUS + password + audit).
- **Keputusan:** `POST /api/admin/respondents/delete` (`ids` 1-100 unik, `confirmation: 'HAPUS'`, `password`). Pemilihan lewat kotak centang di daftar (pilih semua per halaman) dan tombol di detail. Pengaman sama dengan hapus semua; audit `ADMIN_DELETE_RESPONDENTS` mencatat ID dan jumlah per tabel, tanpa nama/tanggal lahir. Hanya responden asli (bukan pratinjau); id yang tidak ada diabaikan.
- **Alasan:** Kebutuhan membersihkan data uji coba tertentu tanpa menghapus semuanya; pola route, validator, dan audit mengikuti purge yang sudah ada.
- **Dampak/Alternatif yang ditolak:** Dialog konfirmasi tanpa password (ditolak: data penelitian asli bisa ikut terhapus). Hapus per baris saja (lambat untuk pembersihan banyak data). Soft delete responden (di luar PRD; penghapusan tetap permanen seperti zona bahaya).

## 2026-12-10 — Revisi 13 butir Likert dan pemindahan V07_1 ke V06 (konfigurasi profil v2)

- **Konteks:** Pemilik merevisi redaksi 13 butir Likert (V01_2, V01_3, V02_2, V02_3, V03_1, V03_3, V04_2, V04_3, V05_1, V05_2, V06_1, V07_1, V12_1) agar berlaku untuk belanja online secara umum, bukan satu produk atau siaran tertentu. Kode soal tidak berubah, jadi profil tetap terhubung.
- **Keputusan:** (1) Teks di `backend/db/lib/instrument-60.js` diperbarui, lalu database disamakan lewat `backend/db/apply-instrument-text.js` yang memakai `updateQuestion` (soal berjawaban otomatis mendapat versi baru; dry run tanpa `--yes`). (2) Sebelas butir hanya diperumum, pemetaan konstruk tidak berubah. (3) **V07_1 ("lebih yakin membeli setelah melihat pengalaman pembeli lain") maknanya bukti sosial, bukan interaktivitas pembawa siaran, jadi dipindah ke variabel V06** (setara umpan balik informasi, Gong 2023) dengan kodenya tetap. V06 punya 3 butir skala, V07 tinggal 1 (`V07_3`). `PROFILE_CONFIG_VERSION` naik ke 2.
- **Alasan:** Kode soal adalah kunci data penelitian dan tidak boleh berubah; yang berubah hanya pemetaan di konfigurasi. V07 hanya skor tambahan, jadi tipe pembeli tidak terpengaruh, sedangkan V06 menyusun kecenderungan S sehingga tipe sebagian responden bisa bergeser.
- **Dampak/Alternatif yang ditolak:** Pemindahan ini tafsiran pengembang dari struktur konstruk jurnal, bukan temuan jurnal. V07 satu butir tidak punya konsistensi internal. Jawaban lama tetap terikat ke versi soal lama, sehingga hasil responden lama dan baru pada 13 kode ini bisa tidak sebanding; sebaiknya data uji coba dibersihkan sebelum pengambilan data sungguhan. Ditolak: membuat kode baru (memutus data historis), tetap di V07 (konstruk tidak cocok dengan teks baru).

## 2026-12-10 — Halaman pengantar petunjuk pengisian dan simulasi belanja (PRD v1.21)

- **Konteks:** Responden langsung masuk soal setelah data diri dan langsung ke katalog setelah survei, tanpa penjelasan. Peneliti menyediakan dua teks pengantar.
- **Keputusan:** (1) Dua rute baru, `/petunjuk` (status REGISTERED/SURVEYING) dan `/simulasi` (status SHOPPING), masing-masing berisi teks peneliti dan satu tombol Lanjut. (2) Tanpa migrasi dan tanpa status baru; server tidak mencatat "sudah baca". Resume dengan kode lanjut tetap ke `/survei` atau `/belanja`. (3) Nominal saldo di `/simulasi` memakai `saldoAwal` responden dari `GET /api/shop/cart`, bukan "Rp500.000" tetap. (4) Sapaan "kamu" pada teks simulasi dipertahankan sesuai teks peneliti, sedangkan antarmuka lain memakai "Anda".
- **Alasan:** Halaman sendiri membuat teks tidak tertimbun soal atau katalog. Saldo diatur admin dan dibekukan per responden (AGENTS §4.1, §4.6), jadi teks tetap bisa salah bila pengaturan berubah.
- **Dampak/Alternatif yang ditolak:** Responden yang menyegarkan `/survei` atau membuka kembali lewat kode lanjut tidak melihat petunjuk lagi. Ditolak: kolom "sudah baca" di DB (migrasi dan guard server untuk nilai penelitian yang kecil), kotak petunjuk di atas soal (tertimbun paginasi).

## 2026-12-10 — Revisi tahap 2: 20 butir Likert nomor 27-60

- **Konteks:** Pemilik merevisi 20 butir Likert lagi (V06_2, V08_2, V08_3, V09_2, V09_3, V07_3, V12_3, V10_2, V10_3, V11_1, V11_3, V16_1, V17_1, V17_3, V18_1, V18_3, V19_1, V19_2, V20_1, V20_3) agar umum untuk belanja online atau siaran langsung belanja online. Kode soal tidak berubah.
- **Keputusan:** Teks diganti di `backend/db/lib/instrument-60.js` dan database disamakan dengan `backend/db/apply-instrument-text.js` (soal berjawaban mendapat versi baru). Tidak ada soal yang dipindah antarvariabel dan tidak ada bobot yang berubah, jadi `PROFILE_CONFIG_VERSION` tetap 2. Hanya label V09 ("Hiburan belanja online") dan V16 ("Persepsi risiko belanja online dan media sosial") disesuaikan.
- **Alasan:** Pergeseran makna yang ada (V09_2, V16_1, V20_3, V11_1) masih berada dalam konstruk yang sama menurut struktur konstruk jurnal, jadi pemetaan kecenderungan tetap berlaku. Ini penilaian pengembang, bukan temuan jurnal.
- **Dampak/Alternatif yang ditolak:** Jawaban lama tetap terikat ke versi soal lama sehingga hasil lama dan baru pada 20 kode ini tidak sebanding; sebaiknya data uji coba dibersihkan sebelum pengambilan data sungguhan. Pilihan ganda terkait siaran (V07_2, V08_1, V09_1, V12_2, V10_1, V11_2) belum direvisi pemilik sehingga masih menyebut siaran.

## 2026-12-11 — Tema admin neumorphism hibrida (biru, terang dan gelap biru tinta)

- **Konteks:** Pemilik ingin warna admin lebih menarik. Palet QuestUI dicoba lalu ditolak; neumorphism biru dipilih setelah mock dibandingkan dengan admin asli. Syarat: ukuran huruf tidak berubah (root 12 px desktop tetap), ringan di semua perangkat, hanya admin.
- **Keputusan:** (1) Token admin diganti di `frontend/src/styles/admin-theme.css`: dasar tunggal untuk halaman, kartu, dan sidebar (terang `#E0E5EC`, gelap `#252B3A`), aksen biru (`#2F46C0` / `#94ABFF`), dua lapis bayangan statis (`--nm-*`), radius lebih besar. (2) Timbul untuk kerangka dan kontrol (panel `rounded-xl border`, tombol, sidebar, header, overlay), cekung untuk isian dan item aktif; tabel dan daftar tetap rata. (3) Komponen bersama memakai varian Tailwind baru `admin:` (`.theme-admin &`) sehingga responden tidak berubah. (4) Dialog, sheet, dan daftar pilihan kini masuk ke `#admin-root` lewat `useOverlayTarget()` (`frontend/src/lib/portal.js`; target diisi saat `onMounted` karena `#admin-root` belum ada di dokumen ketika komponen overlay di-setup) agar memakai token admin (sebelumnya masuk `<body>`, di luar tema). (5) Warna destructive dan warning tema terang digelapkan (`#9F1D14`, `#7A4200`) agar teks di atas lencana tint lulus 4,5:1 menurut axe. (6) `.claude/**` dikecualikan dari ESLint dan Prettier karena berisi skill pihak ketiga, bukan kode proyek.
- **Alasan:** Aksen biru murni `#5B7CFA` hanya 2,9:1 sebagai teks, jadi teks dan label memakai biru lebih gelap; isian diberi garis 1 px karena bayangan saja tidak memenuhi kontras batas komponen 3:1. Bayangan ganda statis dan tanpa filter menjaga render tetap ringan; panel di dalam panel dibuat rata untuk membatasi jumlah bayangan.
- **Dampak/Alternatif yang ditolak:** Panel admin tidak memakai komponen `Card`, melainkan elemen dengan kelas `rounded-xl` dan `border`; aturan timbulnya diletakkan di `admin-theme.css` dengan selektor kelas itu (konvensi, bukan varian per berkas). Neumorphism penuh pada baris tabel dan daftar soal ditolak (berat dan sulit dibaca). Sidebar tema terang kini terang, tidak lagi selalu gelap. Font tetap Plus Jakarta Sans, tanpa dependensi baru.

## 2026-12-11 — Transisi halus antar halaman admin

- Konteks: pindah menu admin terasa kasar karena konten berganti seketika. Syarat pengguna: halus, ringan, aman di semua perangkat.
- Keputusan: `<Transition name="admin-page" mode="out-in">` pada `RouterView` di `AdminLayout.vue` (kunci `route.path`, jadi ganti filter/halaman daftar tidak beranimasi). CSS di `admin-theme.css` hanya menganimasikan `opacity` dan `transform` (masuk 200 ms dengan geser 6 px, keluar 120 ms tanpa geser). Responden tidak berubah. Helper axe e2e menunggu transisi selesai sebelum memindai.
- Alasan: opacity dan transform diproses compositor tanpa layout/repaint; tanpa dependensi dan tanpa View Transitions API (dukungan belum merata). Reduced motion: durasi dipaksa 0,01 ms oleh `base.css` dan geser dimatikan eksplisit.
- Dampak/Alternatif yang ditolak: View Transitions API (belum merata di browser), animasi shadow/blur (berat), library animasi (dependensi baru). Halaman admin baru wajib punya satu elemen akar (dijaga `e2e/admin-transition.spec.js`).

## 2026-12-11 — Dropdown admin hibrida (panah sendiri + daftar base-select di desktop)

- Konteks: dropdown admin adalah `<select>` bawaan browser (9 tempat); daftar terbukanya digambar sistem operasi sehingga kotak dan tidak ikut tema neumorphism.
- Keputusan: hanya CSS di `admin-theme.css` (scope `.theme-admin select`). Semua perangkat: `appearance: none` + panah SVG sendiri. Desktop pointer halus di Chrome/Edge >= 135 (`@supports (appearance: base-select)`): daftar membulat, timbul, mengikuti tema, opsi terpilih berteks aksen dengan centang, fade 150 ms. HP, layar sentuh, dan browser lain tetap picker bawaan.
- Alasan: tanpa JS dan tanpa library; markup, `v-model`, aksesibilitas, dan 13 pemanggilan `selectOption` di e2e tidak berubah; picker HP asli paling nyaman disentuh. Kontras: teks terpilih vs hover 5,4:1 (terang dan gelap), panah 5,9:1 dan 6,7:1.
- Dampak/Alternatif yang ditolak: mengganti ke komponen `Select` Reka UI (picker HP hilang, 9 file dan 13 tes ditulis ulang). Firefox/Safari tidak mendapat daftar membulat (dicatat, tidak diuji).

## 2026-12-11 — Filter Kategori dan Grup produk memakai select, pilihan dari server

- Konteks: Kategori dan Grup di filter produk adalah `<input list>` + `<datalist>`. Daftar saran datalist digambar browser dan tidak bisa mengikuti tema (hitam di tema gelap). Pilihannya juga hanya diambil dari 20 produk di halaman yang tampil.
- Keputusan: keduanya menjadi `<select>` ("Semua" + nilai). `GET /api/admin/products` menambah field `filterOptions: { kategori, grup }` (nilai unik seluruh produk yang belum dihapus) sehingga pilihan lengkap dan stabil walau filter/halaman berubah. Filter backend memang mencocokkan persis (`lower(kolom) = lower(?)`), jadi perilaku hasil filter tidak berubah. Isian "Grup produk" di form tetap teks bebas.
- Alasan: select otomatis memakai gaya dropdown tema admin; tanpa dependensi baru; satu query ringan tambahan.
- Dampak/Alternatif yang ditolak: combobox kustom (komponen dan tes baru, lebih berat); mengumpulkan opsi di klien (tidak lengkap saat paginasi).

## 2026-12-11 — Grafik "Responden per hari": area lembut + garis, sumbu bulat

- Konteks: grafik lama (bar tebal + garis bertitik di tiap hari) terasa kasar: sumbu berdesimal (`2,5`) untuk data hitungan, titik di hari kosong, tanpa akses keyboard. Pengguna memilih varian B dari tiga mock.
- Keputusan: Daftar = area transparan dengan garis 1,5 px, Selesai = garis 2,5 px; kurva monoton (Fritsch-Carlson) agar tidak melewati nol. Sumbu Y hanya bilangan bulat (`niceTicks` di `frontend/src/lib/chart-scale.js`, diuji unit). Titik hanya di puncak penyelesaian dan hari aktif. Tooltip lewat pointer dan panah kiri/kanan/Home/End (Escape menutup), diumumkan lewat `aria-live`; tabel sr-only yang sudah ada dipertahankan. Ruang atas grafik disisakan untuk tooltip agar tidak menutupi garis.
- Alasan: SVG murni, tanpa library, hanya satu kurva halus; keyboard dan pembaca layar tercakup.
- Dampak/Alternatif yang ditolak: bar berpasangan (A) dan bar + garis tipis (C). Kurva halus menyiratkan nilai di antara dua hari; diterima karena dipilih pengguna dan datanya tetap terbaca di tooltip dan tabel.

## 2026-12-11 — Penanda menu aktif meluncur (sidebar dan menu bawah)

- Konteks: penanda aktif (latar cekung + garis aksen) menempel pada tiap menu sehingga berpindah seketika saat ganti halaman.
- Keputusan: satu elemen penanda yang digerakkan dengan `transform` (+ `height`/`opacity`), 250 ms `ease-out` (`.nav-slide` di `admin-theme.css`). Sidebar: posisi diukur dari `li[data-active]` lewat `useNavIndicator` (`components/admin/use-nav-indicator.js`); pengukuran pertama dan perubahan tata letak (ciut/besar, resize) meloncat tanpa gerak, hanya pindah halaman yang meluncur. Menu bawah HP: tanpa JS pengukur, `translateX(calc(var(--i) * (100% + 2px)))` dari indeks menu aktif. Tautan aktif hanya menebal; `aria-current` tidak berubah. Reduced motion mematikan transisi. Helper axe e2e menunggu transisi di `#admin-root` selesai.
- Alasan: satu elemen jauh lebih sedikit dari bayangan per menu, hanya properti compositor, tanpa library.
- Dampak/Alternatif yang ditolak: pudar-dan-tumbuh per menu (tanpa gerak berpindah), CSS anchor positioning (dukungan browser belum merata).

## 2026-12-11 — Skeleton, angka dan bar tumbuh, tekan tombol (admin)

- Konteks: admin hanya menampilkan teks "Memuat..." dan angka/bar muncul tiba-tiba.
- Keputusan: `AdminSkeleton` (kerangka sesuai tinggi isi, label sr-only), `AnimatedNumber` (hitung naik sekali 400 ms, dilewati reduced-motion), kelas `.bar-grow` (scaleX, 40 ms per batang), tombol admin `active:scale-[0.98]`.
- Alasan: memberi tahu bahwa data baru tiba tanpa loop; hanya transform/opacity, token gerak admin.
- Dampak/Alternatif yang ditolak: `LoadingState` dibiarkan karena dipakai halaman responden; toast bertema ditunda karena Toaster berada di luar `#admin-root`.

## 2026-12-12 — Panel "Hasil belanja" dihapus dari dashboard admin

- Konteks: pemilik menilai ringkasan 5 angka dan 7 kartu batang hasil belanja tidak terlalu penting setelah dilihat kembali.
- Keputusan: `ShoppingPanel.vue` dihapus dan tidak dipasang di `DashboardPage.vue`; `getShoppingStats` di sisi frontend dihapus karena tidak terpakai. Backend (`GET /api/admin/stats/shopping`, service, tes) dan ekspor Excel tidak diubah. PRD naik ke v1.22.
- Alasan: permintaan hanya menyangkut tampilan; data tetap bisa dipulihkan atau dipakai analisis tanpa migrasi.
- Dampak/Alternatif yang ditolak: menghapus endpoint backend (perubahan lebih besar, sulit dibatalkan); menyimpan ringkasan 5 angka (mock B) dan hanya menghapus 3 kartu rata-rata bayar (mock C), tidak dipilih. `BarList.vue` dipertahankan karena dipakai `FunnelPanel` dan `RespondentProfile`.

## 2026-12-12 — Saklar tema gelembung di header admin

- Konteks: tombol tema berupa tombol ghost biasa; pemilik meminta saklar berbentuk gelembung kaca yang bergeser halus (referensi video, varian A dipilih dari mock).
- Keputusan: `ThemeSwitch.vue` menggantikan tombol di `AdminHeader.vue`. Tetap satu `<button>` (`aria-pressed` = tema gelap aktif, nama "Ganti ke tema gelap/terang"), gelembung bergeser 300 ms dan melar sebentar, ikon matahari/bulan bertukar. Warna ikon dan kilau lewat variabel `--ts-*` di `admin-theme.css`. Ukuran dalam px (root font admin 12 px): 52x26 di HP tanpa label, 84x28 dari lebar sm dengan label tujuan; area sentuh 44 px.
- Alasan: komponen sendiri tanpa library, hanya transform/opacity, tes dan keyboard yang ada tetap berlaku.
- Dampak/Alternatif yang ditolak: `role="switch"` (mengubah nama dan tes). Pelajaran: aturan `:global(.x) .y` di SFC scoped dikompilasi menjadi aturan untuk `.x` sendiri sehingga warna ikon bocor ke seluruh teks; gunakan variabel CSS tema. Tes e2e kini menjaga warna h1 tidak kuning.

## 2026-12-12 — Ekspor rangkuman (dashboard dan per responden)

- Konteks: ekspor yang ada berupa data mentah (8 sheet); pemilik ingin rangkuman hasil survei yang penting saja di dashboard dan di tiap responden.
- Keputusan: dua endpoint GET baru (`/api/admin/export/summary`, `/api/admin/respondents/:id/export`) menghasilkan Excel kecil lewat exceljs dari service yang sudah ada (`getDashboardStats`, `getProfileStats`, `getRespondentDetail`), tanpa SQL baru. Dashboard: Ringkasan, Tipe_Pembeli, Catatan, mengikuti filter panel profil. Responden: Ringkasan dan Belanja; nama ikut (permintaan pemilik setelah versi awal hanya memuat ID), tanggal lahir tidak. Nama lewat `textCell` (aman formula) dan tidak masuk audit log (hanya id). Rate limit `adminExport` dan audit `ADMIN_EXPORT` dipakai ulang. Data demo menjadi 13 responden (tambah "Selesai Tiga").
- Alasan: tanpa dependensi baru, konsisten dengan ekspor yang ada, mudah diuji karena pembentuk buku kerja berupa fungsi murni.
- Dampak/Alternatif yang ditolak: PDF (butuh library PDF atau dialog cetak); menambah sheet ke ekspor 8 sheet (mengubah format yang tercantum di PRD §11).

## 2026-12-12 — Scroll reveal di halaman admin (`v-reveal`)

- Konteks: gerak masuk admin hanya `.rise` berbasis waktu di dashboard; panel di bawah layar sudah selesai beranimasi sebelum terlihat, jadi saat di-scroll tidak ada gerak.
- Keputusan: direktif `v-reveal` (`frontend/src/directives/reveal.js`) dengan satu `IntersectionObserver` bersama. Blok yang berada di bawah layar saat dipasang disembunyikan (opacity 0, turun 12 px) lalu muncul sekali (300 ms, hanya opacity + transform) ketika masuk viewport. Blok yang sudah terlihat, sudah terlewat, atau pengguna ber-`prefers-reduced-motion` tidak pernah disembunyikan. Blok yang terlewati saat lompat jauh ikut ditampilkan. `threshold: 0` agar blok yang lebih tinggi dari layar tetap terpicu.
- Alasan: memandu mata ke blok yang baru terlihat tanpa loop; tanpa dependensi baru; konten tidak pernah terkunci tersembunyi (jaring pengaman reduced-motion dan print di CSS).
- Dampak/Alternatif yang ditolak: animasi CSS `animation-timeline: view()` (dukungan browser belum merata); library animasi scroll (dependensi tambahan). Tidak dipasang pada header, sidebar, dialog, toast, dan keadaan loading/kosong/error, serta halaman pendek (Akun) yang seluruh isinya sudah terlihat.

## 2026-12-12 — Berkas instrumen xlsx berformat rapi dan membawa sheet Petunjuk

- Konteks: `docs/instrumen/kuesioner-60.xlsx` hanya berisi sheet Soal dengan semua kolom selebar 18 dan tanpa bungkus teks, sehingga teks soal dan opsi sulit dibaca; template impor dari admin punya sheet Petunjuk.
- Keputusan: `pnpm instrumen:docs` kini menulis sheet Soal (21 kolom header yang sama dengan template, lebar per kolom, teks dibungkus, header berlatar dan dibekukan bersama kolom `kode_soal`, filter header) dan sheet Petunjuk yang memakai `QUESTION_GUIDE_ROWS` yang sama dengan template unduhan (satu sumber).
- Alasan: berkas yang diberikan ke peneliti harus terbaca rapi dan identik strukturnya dengan template; importer hanya membaca sheet pertama sehingga sheet tambahan aman. Isi soal tidak berubah (sudah sama dengan `instrument-60.js` dan database).
- Dampak/Alternatif yang ditolak: sel teks tidak diberi awalan `'` (sanitasi ekspor) karena berkas ini dibaca apa adanya oleh importer; tes memastikan tidak ada teks instrumen berawalan karakter formula. Berkas `.xlsx` tetap di-gitignore (`*.xlsx`), jadi dibangkitkan lokal dengan `pnpm instrumen:docs`.

## 2026-12-14 — Auto-refresh admin lewat WebSocket

- Konteks: halaman admin hanya mengambil data saat dibuka; pemilik meminta layar memperbarui diri lewat WebSocket.
- Keputusan: server mengirim sinyal `{ type: 'changed', topics }` di `/api/admin/ws` (sesi admin + cek Origin, dicek ulang tiap 30 detik), lalu admin mengambil ulang data lewat API yang sudah ada. Satu middleware (`publish-changes.js`) mengumumkan setiap mutasi 2xx; sinyal digabung paling banyak sekali per 2 detik. Halaman Pengaturan tidak disegarkan agar isian belum disimpan tidak tertimpa. Dependensi baru: `ws` (Node belum punya server WebSocket bawaan). Penyegaran latar belakang yang gagal kini tidak mengganti data yang sudah tampil.
- Alasan: tidak ada PII di WebSocket, format API tidak berubah, bebas beban saat tidak ada perubahan.
- Dampak/Alternatif yang ditolak: SSE (pemilik meminta WebSocket); polling berkala (beban terus-menerus). Bus sinyal ada di memori, jadi hanya berlaku untuk satu proses server; perubahan lewat skrip database (mis. `db:seed:demo`) tidak memicu sinyal.

## 2026-12-14 — Tata letak Excel rangkuman per responden

- Konteks: rangkuman per responden hanya berupa teks dengan baris tebal; pemilik memintanya terlihat profesional.
- Keputusan: sheet Ringkasan satu halaman A4 (pita judul, tiga angka utama, profil dua kolom, skor enam kecenderungan urut dari tertinggi dengan tingkat dan batang teks `█░`, kualitas data berwarna sekaligus bertulisan) dan sheet Belanja bertabel dengan baris total dan format `Rp`. Isi data, endpoint, dan rangkuman dashboard tidak berubah. Pembentuknya dipindah ke `summary-respondent.js`.
- Alasan: batang teks dan gaya sel tampil sama di Excel, WPS, dan Google Sheets tanpa dependensi baru; nilai uang tetap integer.
- Dampak/Alternatif yang ditolak: grafik radar sebagai gambar dan sheet Jawaban (tidak dipilih pemilik).

## 2026-12-14 — Nama file ekspor admin yang mudah dibaca

- **Konteks:** nama unduhan bergaya kode (`survei-konsumen_rangkuman-responden_20261214-0907.xlsx`) dan file per responden tidak bisa dibedakan.
- **Keputusan:** permintaan pemilik: file per responden memuat ID + nama + tanggal; ekspor lain memakai judul berbahasa Indonesia + tanggal dan jam WIB. Karakter yang dilarang Windows dibuang, nama dipotong 60 karakter. PRD §11 diperbarui.
- **Alasan:** mudah dicari di folder unduhan tanpa membuka file.
- **Dampak:** nama responden kini terlihat di nama file dan riwayat unduhan, jadi file perlu diperlakukan sebagai data pribadi. Nama tidak masuk log server (logger hanya mencatat status respons). Alternatif yang ditolak: ID saja.

## 2026-12-14 — Gambar unggahan disimpan sebagai WebP

- **Konteks:** format masukan dipertahankan, sehingga PNG berisi foto tetap sekitar 800 KB. Foto HP tegak bisa tersimpan 1200x1600 karena batas ukuran dihitung sebelum rotasi EXIF.
- **Keputusan:** pemilik menyetujui setelah melihat mock perbandingan. Semua unggahan baru (satuan dan massal) disimpan sebagai WebP kualitas 82 dengan `smartSubsample`; rotasi dulu, lalu `fit: inside` 1200 px. Batas 2 MB, magic bytes, dan format masukan tidak berubah.
- **Alasan:** pada tiga foto produk nyata ukuran turun dari 808-863 KB menjadi 62-106 KB, jadi katalog lebih cepat terbuka di HP responden.
- **Dampak/Alternatif yang ditolak:** kompresi membuang sebagian detail halus. File lama tidak dikonversi karena nama file tidak pernah ditimpa dan snapshot katalog responden membekukan path lama. WebP lossless ditolak (sekitar 400 KB per foto).

## 2026-12-14 — Auto-refresh admin pindah dari WebSocket ke SSE

- **Konteks:** pemilik meminta SSE agar pemasangan di server lebih sederhana. Menggantikan keputusan "Auto-refresh admin lewat WebSocket" di atas.
- **Keputusan:** `GET /api/admin/stream` di belakang `requireAdmin`; klien `EventSource` dengan sambung ulang sendiri. Jeda penggabungan sinyal naik dari 2 ke 10 detik (dipilih pemilik). Dependensi `ws` dihapus.
- **Alasan:** arahnya memang hanya server ke browser, cukup HTTP biasa. Saat survei ramai, data admin diambil ulang paling banyak 6 kali per menit (sebelumnya 30).
- **Dampak/Alternatif yang ditolak:** pemeriksaan `Origin` yang ada di upgrade WebSocket tidak berlaku untuk `EventSource` se-asal; perlindungan bertumpu pada cookie `SameSite=Lax`, tanpa CORS, dan jalur yang hanya membaca. Lewat HTTP/1.1 browser membatasi 6 koneksi per alamat. Spec e2e yang memakai `networkidle` memblokir aliran ini.

## 2026-12-14 — File env dipisah per aplikasi

- **Konteks:** satu `.env` di akar repo dibaca backend, skrip, tes, dan konfigurasi Vite. Senior pemilik menyarankan memindahkannya agar lebih rapi.
- **Keputusan:** pemilik memilih `backend/.env` dan `frontend/.env`. Frontend tidak lagi membaca file env backend; alamat proxy dev berasal dari `VITE_BACKEND_URL` (bawaan port 3000).
- **Alasan:** batas tiap aplikasi jelas, dan rahasia backend tidak lagi berada di sumber env yang dipakai untuk bundle browser.
- **Dampak/Alternatif yang ditolak:** bila `PORT` backend diubah, `VITE_BACKEND_URL` harus ikut diubah. Server yang sudah terpasang harus memindahkan `.env` ke `backend/`. Tetap satu file di akar (lebih sederhana) tidak dipilih.

## 2026-12-14 — Daftar responden menjadi rangkuman hasil

- **Konteks:** pemilik ingin membuka detail dengan klik baris dan melihat ringkasan hasil langsung di daftar.
- **Keputusan:** pemilik menyetujui mock. Skor dihitung saat daftar dibaca (`scoreRespondent` + `tendencyExtremes`, maksimal 100 baris per halaman); seri diurutkan sama seperti penentu tipe utama. Tanda duplikat dan gagal atensi disembunyikan dari daftar (pilihan pemilik).
- **Alasan:** satu rumus dengan halaman detail, tanpa migrasi.
- **Dampak/Alternatif yang ditolak:** responden bertanda hanya terlihat setelah detail dibuka; sortir menurut waktu tidak lagi ada di header (urutan bawaan tetap terbaru di atas). Menyimpan skor di database ditolak karena bisa basi saat konfigurasi profil berubah.

---

## 2026-12-14 — Menu Data & Ekspor dengan filter

- Konteks: pemilik ingin melihat dan mengekspor data dengan filter dari menu sendiri, bukan panel ekspor di dasar dashboard yang hanya punya pilihan semua/selesai.
- Keputusan:
  1. Menu `/admin/ekspor` dengan filter langsung berlaku, daftar responden yang cocok, lalu tombol ekspor. Semua ekspor (8 sheet, CSV, rangkuman) memakai filter yang sama lewat satu fungsi `findMatchingRespondents`; ekspor 8 sheet memakai daftar id dari snapshot transaksi yang sama.
  2. Filter kecenderungan = kecenderungan tertinggi (sama dengan kolom menu Responden), dihitung di service karena skor tidak disimpan. Tanpa pilihan "Campuran".
  3. Parameter `scope` diganti filter `status`; tanpa filter berarti semua responden asli.
  4. Menu bawah HP tetap 7 kolom: Data & Ekspor masuk popup Responden. Delapan kolom membuat area sentuh sekitar 40 px pada layar 360 px (di bawah 44 px).
  5. Lebar kolom 8 sheet diukur dari 200 baris pertama per sheet yang ditahan sebelum sheet ditulis (ExcelJS streaming harus menulis lebar sebelum baris). Sheet dibuka berurutan agar urutan sheet tetap.
  6. Rangkuman dari menu ini memuat nama di sheet `Daftar_Responden` (keputusan pemilik). Rangkuman dari panel Kecenderungan belanja tetap tanpa nama.
- Alasan: isi file sama dengan yang terlihat di layar; nama file berbeda per filter memudahkan arsip.
- Dampak/Alternatif yang ditolak: filter hanya di pemanggil ekspor tanpa daftar (pemilik memilih lihat dulu lalu ekspor); delapan item menu bawah HP (area sentuh terlalu kecil).

## 2026-12-14 — Penjelasan arti tipe pembeli

- Konteks: pemilik menilai "Pembeli waspada" dan tipe lain tidak dipahami pembaca awam; tampilan disetujui lewat `mock/penjelasan-tipe.html`.
- Keputusan: kartu detail responden dan rangkuman Excel per responden menampilkan `TENDENCY_DESCRIPTION` (shared). Tipe campuran berjudul "Campuran" dengan penjelasan kedua tipe. Dua kalimat konsistensi lama digabung jadi satu baris "Dasar penilaian".
- Alasan: teks awam, tanpa mengubah perhitungan (`PROFILE_CONFIG_VERSION` tetap).
- Dampak: teks penjelasan adalah draf, perlu ditinjau peneliti.

## 2026-12-15 — Filter Data Responden dan Produk diterapkan otomatis

- Konteks: arahan pemilik; tombol "Terapkan filter" dianggap langkah berlebih. Tampilan disetujui lewat mock.
- Keputusan: filter diterapkan 300 ms setelah berubah (tanpa dependensi baru); tombol "Terapkan filter" dihapus; "Reset" sebaris dengan "Sampai" mulai lebar `xl`. Sortir dan Reset tetap langsung.
- Alasan: sama dengan perilaku menu Data & Ekspor; jeda mencegah request per huruf.
- Dampak/Alternatif yang ditolak: filter menu Produk semula dibiarkan, lalu disamakan atas permintaan pemilik (composable `useAutoApply` dipakai keduanya).

## 2026-12-15 — Panel filter Data & Ekspor bisa dikecilkan

- Konteks: arahan pemilik; sembilan isian memakan setengah layar. Tampilan disetujui lewat mock.
- Keputusan: awalnya hanya Status, Jenis kelamin, dan Pendapatan; judul "Filter" membuka semua isian. Selalu mulai tertutup, isian tersembunyi tetap berlaku dan terhitung di "(n aktif)".
- Alasan: daftar responden terlihat tanpa menggulir jauh.
- Dampak: daftar filter FR-A-46 tidak berubah.

## 2026-12-15 — Jawaban dan katalog di detail responden bisa dibuka-tutup

- Konteks: arahan pemilik; 60 jawaban dan 40 produk membuat halaman detail terlalu panjang. Tampilan disetujui lewat mock.
- Keputusan: kartu "Jawaban survei" dan "Katalog ditampilkan" mulai tertutup, dibuka lewat judulnya. Mulai lebar `md` tabel dibatasi `70vh` dengan judul kolom menempel; di HP tampil penuh. Ringkasan "dilihat detail · dibeli" tampil di judul katalog. Timeline tidak diubah (pilihan pemilik).
- Alasan: kartu di bawahnya terjangkau tanpa menggulir jauh.
- Dampak/Alternatif yang ditolak: cuplikan 5 baris dan kotak bergulir tanpa buka-tutup.

## 2026-12-15 — Panduan kecenderungan dalam Excel (PRD v1.28)

- Konteks: admin perlu penjelasan lengkap enam kecenderungan untuk dibagikan, berdasar jurnal rujukan. Isi dan susunan disetujui lewat mock; letaknya di daftar sheet CSV (pilihan pemilik).
- Keputusan: pilihan `Panduan_Kecenderungan` di luar `EXPORT_SHEET_NAMES`, tombol menjadi "Unduh Excel", endpoint `GET /api/admin/export/guide`. Temuan jurnal (`guide-content.js`, dengan halaman PDF) dipisahkan dari tafsiran aplikasi. Nama, arti, variabel, dan ambang diambil dari konfigurasi profil; teks soal dari database.
- Alasan: jurnal tidak mendefinisikan enam tipe ini, jadi pembaca harus bisa membedakan temuan dan rancangan. CSV tidak bisa memuat beberapa sheet atau teks terbungkus.
- Dampak/Alternatif yang ditolak: label dukungan Kuat/Sedang/Terbatas adalah penilaian aplikasi, bukan dari jurnal; temuan dicocokkan dengan abstrak dan bagian hasil, bukan seluruh artikel, sehingga perlu ditinjau peneliti. Ditolak: CSV teks polos, sheet tambahan di rangkuman, tombol terpisah. Perubahan konfigurasi profil harus diikuti peninjauan `guide-content.js`.

## 2026-12-15 — Logo aplikasi di ikon tab dan halaman

- Konteks: tab browser masih memakai ikon bawaan; pemilik repo memberi logo "D" biru (PNG 159×148, latar putih).
- Keputusan: `frontend/public/favicon.png` (logo di kotak putih persegi) untuk ikon tab dan apple-touch-icon; `frontend/public/logo.png` (latar transparan, bentuk asli) untuk di dalam halaman lewat `BrandLogo.vue`. Header survei/belanja dan header admin HP hanya logo; beranda, mulai, lanjutkan, ditutup, login admin, dan sidebar admin terbuka memakai logo + nama.
- Alasan: logo biru tanpa latar sulit terlihat di tab biru; nama tidak muat di header HP 360 px.
- Dampak/Alternatif yang ditolak: ikon "besarkan menu" sidebar diciutkan diganti logo (klik logo tetap membesarkan). Logo tidak digambar ulang sebagai SVG.

## 2026-12-15 — Perapian gerak dan umpan balik admin

- Konteks: tabel admin diam saat disorot, hasil simpan berupa banner statis, form produk muncul mendadak, paginasi hanya "Hal x/y". Mock: `docs/mock/admin-perapian.html`.
- Keputusan: baris tabel menyala saat hover/fokus dan masuk bergilir 40 ms (maks. 8 langkah); ikon urutan berputar; hasil simpan/hapus/unggah produk lewat toast (vue-sonner, ikut tema admin, pojok kanan bawah, di atas menu bawah HP); form produk membuka lewat `ExpandTransition` (tinggi + pudar 200 ms, fokus ke kolom pertama, kembali ke pembuka, Esc menutup); komponen `AdminPagination` ("21-40 dari 245 responden" + tombol angka) dipakai di Produk, Responden, Data & Ekspor.
- Alasan: umpan balik dan gerak memandu mata tanpa menambah dekorasi; semua hanya opacity/transform/height dan mati saat `prefers-reduced-motion`.
- Dampak/Alternatif yang ditolak: galat validasi form tetap banner (harus menetap dekat form). Halaman Soal belum memakai toast/`AdminPagination` (di luar mock). Teks "Total: n" diganti rentang baris; e2e responden disesuaikan.

## 2026-12-15 — Rilis ke server kantor lewat tombol GitHub Actions
- Konteks: rilis ke `survey.dtech-engineering.com` (server kantor `10.10.1.14`) hanya bisa dari laptop di jaringan kantor, lewat aaPanel. Pemilik perlu merilis dari luar kantor. Tes selama ini hanya berjalan di laptop, yang sering kehabisan memori.
- Keputusan: satu workflow `.github/workflows/rilis-kantor.yml`, dipicu tombol "Run workflow" (hanya akun pemilik, hanya dari `main`). Ia menjalankan `pnpm lint`, `pnpm test`, dan `pnpm test:e2e` dengan PostgreSQL sementara, membangun paket dengan cara yang sama seperti `git archive` + `frontend/dist`, lalu menerbitkan GitHub Release `rilis-YYYYMMDD-HHMM-sha7`. Server kantor menarik Release itu sendiri (pengawas systemd di repo Beehive) dan merilisnya dengan cadangan dan kembali otomatis bila gagal. Paket memuat `frontend/dist/rilis.txt` berisi commit lengkap; workflow menunggu berkas itu tayang di situs publik sebelum hijau. Pada pull_request yang mengubah berkas workflow ini, gerbang dan pembuatan paket berjalan tanpa merilis.
- Alasan: tanpa port masuk, tanpa rahasia baru di GitHub maupun server, dan hanya versi yang lolos seluruh tes yang bisa dirilis. Menit GitHub Actions gratis untuk repo publik.
- Dampak/Alternatif yang ditolak: kode aplikasi (backend, frontend, shared) dan dependensi tidak berubah. Siapa pun dengan hak tulis di repo ini tetap menentukan kode yang bisa dirilis; daftar akun pemicu menahan rilis tak sengaja, bukan penyerang yang sudah punya hak tulis. Ditolak: bot Telegram (lebih banyak kode dan token yang harus dijaga), menaruh workflow di repo privat Beehive (server butuh token baca).

## 2026-12-16 — Anggap responden selesai (PRD v1.29)

- Konteks: responden yang berhenti di tengah jalan menggantung selamanya dan membuat peringatan di halaman Soal tidak pernah hilang. Mock: `docs/mock/selesaikan-responden.html`.
- Keputusan: kolom `respondents.closed_at` + `settings.auto_close_days`; "dianggap selesai" dihitung saat dibaca (ditutup sejak aktivitas terakhir, atau diam lebih dari N hari), tanpa cron. `touchLastActive` tidak di-throttle bila baris baru saja ditutup. Peringatan soal kini hanya menghitung `SURVEYING`.
- Alasan: `status` tetap menjadi catatan sampai tahap mana responden tiba, sehingga guard, kode lanjut, filter, dan ekspor tidak perlu berubah.
- Dampak/Alternatif yang ditolak: status atau label "Ditutup" (pemilik ingin status dan filter tetap), mengubah ke `COMPLETED` (tercampur dengan yang tuntas), mengunci soal berjawaban (pemilik menolak; risiko dua versi soal dalam satu kolom ekspor diterima).

## 2026-12-16 — Perbaikan hasil penelusuran bug (impor, foto, survei)

- Konteks: penelusuran bug menemukan beberapa perilaku yang merusak data atau berujung 500, dan sebagian perbaikannya perlu memilih aturan.
- Keputusan:
  - Impor soal: soal yang sudah ada bertukar di antara posisi urutan mereka sendiri mengikuti urutan baris file. File lengkap tetap mengurutkan ulang semuanya (FR-A-17); file sebagian tidak melompati soal yang tidak ikut.
  - Impor soal dengan `kode_soal` milik soal terhapus membuat versi berikutnya dari kode itu.
  - Impor produk: kolom opsional (`harga_diskon`, `ongkir`, `deskripsi`, `aktif`) yang tidak ada di header tidak menimpa nilai lama. Kolom yang ada tetapi selnya kosong tetap mengosongkan. Produk terhapus yang diimpor ulang tetap diaktifkan kembali.
  - File foto produk lama hanya dihapus bila tidak dipakai produk lain atau `product_displays.snapshot`.
  - Bila semua soal beku responden terhapus, responden mendapat soal aktif saat ini. Survei tanpa satu soal pun tidak bisa di-submit (422 `INCOMPLETE_SURVEY`).
  - Nama responden menerima apostrof U+2019 (bawaan keyboard HP).
- Alasan: menjaga integritas data penelitian (PRD §7) dan mencegah kehilangan data tanpa pemberitahuan.
- Dampak/Alternatif yang ditolak: menolak impor kode soal terhapus (admin jadi buntu tanpa cara memakai kode itu lagi); tidak pernah menghapus file foto sama sekali (folder upload tumbuh terus). File foto yang hanya dipakai snapshot tetap tersimpan setelah respondennya dihapus.

## 2026-12-16 — Ganti password awal tidak dipaksakan

- Konteks: FR-A-03 mewajibkan ganti password pada login pertama, tetapi paksaan itu dilepas di commit `4cba343` (2026-12-10) tanpa perubahan PRD.
- Keputusan: pemilik memilih tetap tidak memaksa. Akun dengan `mustChangePassword = true` mendapat akses admin penuh. PRD, README, dan plan disesuaikan.
- Alasan: keputusan pemilik repo di sesi 2026-12-16.
- Dampak/Alternatif yang ditolak: paksaan di router dan server ditolak. Password awal atau sementara bisa terus dipakai, termasuk untuk mengekspor data responden.

## 2026-12-16 — Login admin "tinta & biru dtech"

- Konteks: pemilik meminta halaman login yang lebih profesional dan premium, font Bricolage Grotesque + Space Grotesk, animasi masuk bergilir, tombol Masuk dengan squash & stretch + splash, tombol mata di password, dan warna inti perusahaan (biru logo dtech). Mock disetujui: `mock/login-premium.html`.
- Keputusan: `AuthCard` (login, lupa password, reset password) menjadi dua kolom: panel merek hitam tinta + kartu form yang mengikuti tema admin terang/gelap (`styles/auth-theme.css`, token shadcn ditimpa di dalam `.auth-shell`). Biru logo `#008FCD` hanya di tombol utama, kata kedua judul, dan garis struk; teks kecil biru memakai `#00709F` (terang) / `#3FAEE0` (gelap). Ukuran halaman ini dalam px karena root admin desktop 12 px. Squash/splash lewat `useImpactPress` (Web Animations, elemen dibuang setelah selesai). Tombol mata di `PasswordInput` dengan nama sr-only (bukan aria-label) agar `getByLabel('Password')` tetap menunjuk isian. Setelah login berhasil, `#admin-root` mendapat kelas `admin-entry` selama 1,4 dtk: menu, header, lalu panel masuk bergilir. Semua gerak mati saat `prefers-reduced-motion`.
- Dependensi baru: `@fontsource-variable/bricolage-grotesque` dan `@fontsource-variable/space-grotesk` (font di-bundle lokal, tanpa permintaan ke Google Fonts; hanya dimuat di chunk halaman tanpa sesi).
- Alasan: biru adalah warna perusahaan; panel tinta memberi bobot premium tanpa dekorasi; motif tepi struk menyambung ke alur responden yang berakhir di struk. Kontras semua pasangan dihitung (teks >= 5,1:1, batas isian >= 3,4:1).
- Dampak/Alternatif yang ditolak: judul login berubah dari "Login Admin" menjadi "Masuk ke panel admin" (e2e disesuaikan). Helper axe e2e kini juga menunggu animasi CSS sekali jalan selesai agar teks setengah transparan tidak terbaca sebagai pelanggaran kontras. Emas (arah awal mock) diganti biru atas permintaan pemilik.

## 2026-12-17 — Tema responden "Stempel"

- Konteks: pemilik ingin halaman responden tidak polos, tetapi tetap mudah diisi di HP dan ringan. Arah dipilih lewat mock `mock/alur-stempel.html`. PRD sebelumnya meminta halaman responden terang & netral.
- Keputusan:
  - Token dan kelas tema di `frontend/src/styles/respondent-theme.css`, aktif lewat kelas `theme-stamp` pada `<html>` di semua rute non-admin (dialog, sheet, dan toast di portal ikut tertema). Komponen `ui/` yang dipakai bersama admin hanya diubah lewat varian Tailwind `stamp:`.
  - "BERES" muncul saat menyelesaikan halaman ke-`floor(n/2)` dari `n` halaman aktif, jadi mengikuti pengaturan pembagian halaman; satu kali per responden per tab (`sessionStorage`); tidak muncul bila ada jawaban yang gagal tersimpan atau bila survei hanya satu halaman.
  - Sapaan "kamu" di pengantar belanja diganti "Anda" agar sama dengan halaman lain.
- Alasan: keputusan pemilik repo di sesi 2026-12-17.
- Dampak/Alternatif yang ditolak: tema oranye, neon, dan stempel di setiap pergantian halaman (terlalu sering). Perubahan tampilan dapat memengaruhi perilaku responden; data yang dikumpulkan sebelum dan sesudah tema ini tidak sepenuhnya setara. Tanpa dependensi, migrasi, atau perubahan API.

## 2026-12-17 — Animasi pembuka beranda

- Konteks: pemilik ingin kesan pertama beranda tidak muncul seketika. Dipilih dari 13 variasi di `mock/animasi-beranda.html` (nomor 12).
- Keputusan: komponen `IntroBox.vue` di `/` saja, CSS murni, sekali per tab lewat `claimStamp('intro')`. Ketukan pertama hanya menutup animasi dan tidak diteruskan ke tombol di baliknya.
- Alasan: keputusan pemilik repo di sesi 2026-12-17. Durasi 2,25 detik melewati aturan umum 150–300 ms, karena itu dibatasi sekali per tab dan bisa dilewati.
- Dampak/Alternatif yang ditolak: variasi 13 (bayangan lantai, getaran, isi menyusul, petunjuk lewati) ditawarkan, pemilik memilih 12. Tanpa dependensi, migrasi, atau perubahan API.

## 2026-12-17 — Kode lanjut dihapus, sesi 12 jam, animasi karcis

- Konteks: admin menilai kode lanjut tidak berguna untuk survei ini. Pemilik meminta responden cukup membuka lagi link di browser yang sama. Animasi dipilih dari lima variasi di `mock/animasi-data-diri.html` (nomor 1).
- Keputusan:
  - Sesi berlaku 12 jam sejak `last_active_at`, diperiksa di query `findByTokenHash`; `requireRespondent` mencatat aktivitas (throttle 1 menit) dan menyetel ulang cookie `rid`.
  - `activeSessionGuard` di `/`, `/mulai`, `/ditutup` membawa sesi yang belum selesai ke `nextRoute`. Gagal menghubungi server tidak memblokir halaman publik.
  - Kolom `resume_code` (NOT NULL UNIQUE) tetap diisi dan tidak pernah dikirim ke klien, agar tidak perlu migrasi.
  - Karcis dirender di `App.vue` (`TicketTransition` + `useTicketTransition`) karena melintasi `/mulai` dan `/petunjuk`; potongan baru jatuh setelah halaman tujuan siap.
- Alasan: keputusan pemilik repo di sesi 2026-12-17.
- Dampak/Alternatif yang ditolak: tidak bisa lanjut dari perangkat atau browser lain, atau setelah data browser dihapus. HP yang dipinjam dalam 12 jam masuk ke survei sebelumnya yang belum selesai (pemilik memilih langsung masuk, tanpa layar konfirmasi). Yang mengulang setelah 12 jam menjadi baris responden baru. Tanpa dependensi atau migrasi.

## 2026-12-17 — Varian WebP untuk foto produk lama

- Konteks: foto produk di halaman belanja baru muncul beberapa detik setelah di-scroll. Foto yang diunggah sebelum konversi WebP otomatis (`e0ddc17`) masih PNG ±670 KB (41 foto, 27,4 MB), dan kartu memakai `loading="lazy"`. Pada 390 px, 5 Mbps, 99% foto masih kosong saat masuk layar.
- Keputusan: `pnpm uploads:optimize` membuat saudara `<nama>.webp` di folder upload; `/uploads/<nama>.png|jpg` mengirim varian itu bila klien menerima `image/webp` (`Vary: Accept`); menghapus file asli ikut menghapus variannya. Foto katalog dimuat tanpa `loading="lazy"`, `fetchpriority="low"` mulai kartu ke-7. Sesudahnya 2,6 MB dan 0% kosong pada pengukuran yang sama.
- Alasan: URL foto tersimpan di `product_displays.snapshot`, jadi yang diganti berkas kirimannya, bukan URL atau baris DB.
- Dampak/Alternatif yang ditolak: mengonversi lalu menulis ulang `foto_url` dan snapshot ditolak (mengubah data historis). Skrip harus dijalankan sekali di setiap server yang punya foto lama, termasuk produksi.

## 2026-12-17 — Perbaikan celah dari audit bug

- Konteks: audit jalur survei, keranjang, checkout, versi soal, impor, dan auth admin menemukan beberapa celah di pertemuan dua alur (pratinjau vs commit, autosave vs submit, layar vs server).
- Keputusan:
  - Impor soal: kolom yang tidak ada di file mempertahankan nilai soal lama. Aksi (perbarui / versi baru) dihitung ulang saat commit; target yang berubah sejak pratinjau ditolak `CONFLICT`.
  - Autosave dan submit survei mengunci baris responden (`FOR UPDATE`) dan mengecek ulang status; jawaban untuk attention check dibaca di dalam transaksi yang sama.
  - Sebelum dialog checkout dibuka, klien mencocokkan keranjang dengan server. Beda atau tidak tersambung: dialog tidak dibuka. Request autosave dan keranjang punya batas waktu 15 detik.
  - Checkout memvalidasi ulang batas qty per produk (`QTY_EXCEEDS_LIMIT`).
  - Menghapus soal = soft delete semua versi dengan kode yang sama. Kode yang pernah dihapus boleh dipakai lagi sebagai versi berikutnya (sama seperti impor).
  - Hitungan login gagal dinaikkan atomik di SQL. Dua endpoint hapus data responden berbagi limit 10 percobaan / 15 menit per admin.
  - Edit produk dengan path `/uploads/` berbeda yang filenya sudah tidak ada ditolak `CONFLICT`.
- Alasan: menutup jalur data penelitian yang bisa berubah diam-diam tanpa mengubah kontrak API atau skema.
- Dampak/Alternatif yang ditolak: kolom versi/optimistic locking untuk produk dan keranjang ditolak karena butuh perubahan kontrak API.

## 2026-12-18 — Perbaikan UI/UX dari audit (mock disetujui)

- Konteks: audit UI/UX frontend (74 temuan) menghasilkan empat mock di `mock/` (404/sesi/koneksi, form daftar, Likert 360 px, admin mobile). Pemilik menyetujui mock dan meminta penerapan.
- Keputusan:
  - Rute baru `/koneksi` (guard responden menangkap kegagalan `fetchMe`, tombol "Coba lagi" hanya menerima tujuan internal), `/sesi-berakhir` (401 di survei/belanja/struk), dan catch-all 404 (publik + `/admin/*`, yang kedua tetap di balik guard admin).
  - 401 dari `/api/admin/**` (kecuali `/api/admin/auth/**`) ditangani global di `api/http.js` + `main.js`: kembali ke `/admin/login?redirect=...&sesi=berakhir`; login hanya menerima `redirect` di bawah `/admin`.
  - Gagal muat survei, struk, dan daftar produk/soal/responden memakai `ErrorState` dengan tombol "Coba lagi"; teks kosong menyesatkan tidak lagi tampil saat galat.
  - Menu bawah admin HP: 4 tujuan utama + "Lainnya" (Pratinjau, Pengaturan, Akun), label 11 px tidak terpotong; popup memindahkan fokus dan Escape mengembalikannya. Tes e2e `admin-sidebar` dan `admin-accounts` disesuaikan dengan struktur baru.
  - Daftar responden di bawah `lg` tampil sebagai kartu (tabel penuh tetap di desktop); area sentuh kotak centang dan tombol urutan soal 44 px.
  - Pill Likert melebar 6 px per sisi di bawah 400 px (≥ 48 px di 360 px); panah memindahkan fokus; Ctrl/Cmd/Alt + huruf tidak lagi memilih jawaban; teks pager 14 px. `viewport-fit=cover` ditambahkan agar `env(safe-area-inset-*)` bekerja.
  - Form daftar: tanggal lokal (bukan UTC) untuk batas `max`, `min` = 100 tahun lalu, atribut keyboard HP, dan teks "Tombol aktif setelah terisi: ..." (aria-live).
- Alasan: menutup celah ketahanan (layar kosong saat galat/sesi habis) dan target sentuh di bawah 44 px tanpa mengubah kontrak API atau skema.
- Dampak/Alternatif yang ditolak: mock form daftar memakai tombol selalu aktif dan tiga pilihan tanggal lahir. Keduanya ditolak di kode karena bertentangan dengan PRD FR-R-04 (tombol aktif setelah kelima field terisi) dan tipe "Datepicker" PRD §6, serta tes e2e registrasi (tanggal masa depan). Diganti petunjuk alasan tombol terkunci dan `min`/`max` pada date picker. Pemilik dapat memutuskan mengubah PRD bila ingin tombol selalu aktif.

## 2026-12-19 — Menu admin HP: satu tombol ikon + sheet menu (ganti menu bawah 5 kolom)

- Konteks: menu bawah 5 slot (Dashboard, Soal, Produk, Responden, Lainnya) penuh; satu menu baru berarti ada yang harus dikorbankan, dan popup "Lainnya" tidak bisa digulir bila isinya banyak. Lima ide dibandingkan lewat mock di `mock/` (`menu-admin-hp-varian.html`, `menu-admin-hp-satu-tombol.html`, `menu-admin-hp-animasi.html`). Pemilik memilih satu tombol ikon (tanpa tulisan, warna netral, tanpa kolom cari) dengan animasi.
- Keputusan:
  1. `AdminBottomNav.vue` diganti `AdminMenuSheet.vue` (+ `use-menu-sheet.js`). HP (< 768 px) hanya punya satu tombol ikon 56 px di kanan bawah. Ketuk membuka sheet: "Terakhir dibuka" (3 halaman, tanpa halaman yang sedang dibuka) dan semua menu per kelompok Utama / Kelola / Data / Sistem (grid 3 kolom, bisa digulir). Soal dan Produk dibuka dua langkah ke sub-halamannya. Data kelompok: `ADMIN_MENU_GROUPS` di `nav-items.js` (tes unit memastikan setiap item muncul tepat sekali).
  2. Aksesibilitas: sheet `role="dialog"` `aria-modal`, latar (saudara di `#admin-root`) diberi `inert` selama terbuka sehingga Tab tidak keluar; Escape, tombol Tutup, ketuk latar, atau tarik pegangan ke bawah menutup; fokus kembali ke tombol. Fokus awal di menu aktif (bukan kolom cari). Tujuan memakai `<a href>` biasa; klik biasa diberi jeda 150 ms (ubin menyala) sebelum `router.push`, Ctrl/Cmd/Shift/klik tengah dibiarkan.
  3. Gerak (transform/opacity saja, 150-300 ms, mati total di `prefers-reduced-motion`): sheet tumbuh dari tombol, ikon grid berputar jadi silang, menu muncul berurutan 28 ms per ubin, geser kanan/kiri untuk sub-halaman, ubin yang dipilih menyala. Tiap gerak punya fungsi (asal menu, status buka/tutup, urutan baca, konfirmasi pilihan).
  4. "Terakhir dibuka" hanya disimpan di memori komponen (hilang saat muat ulang). Alasan: tidak menyentuh `localStorage` (yang harus divalidasi Zod `.strict()`) untuk fitur kenyamanan.
  5. Ruang bawah halaman admin di HP `pb-28` menjadi `pb-24`; toast admin tetap di kanan bawah dengan offset 104 px sehingga di atas tombol. Animasi masuk setelah login: tombol menyusul paling akhir.
- Alasan: menu bisa bertambah tanpa mengubah bentuk tombol, layar halaman tidak dipotong bar, dan tombol dekat jempol kanan.
- Dampak/Alternatif yang ditolak: Dashboard, Soal, Produk, dan Responden tidak lagi satu ketukan (sekarang dua ketukan: buka menu, pilih). Bar 4 + Menu, bar yang digeser, tombol aksi tengah, dan laci kiri ditolak pemilik. Kolom cari ditolak pemilik. Komponen `Sheet` shadcn tidak dipakai karena mode modal Reka menonaktifkan klik di luar isi sehingga tombol yang sama tidak bisa menutupnya dan ikonnya tidak bisa berubah; tombol, sheet, dan `inert` latar dikelola sendiri (pola yang sama dengan komponen lama). Tes e2e `admin-sidebar` dan `admin-accounts` diganti sesuai.
