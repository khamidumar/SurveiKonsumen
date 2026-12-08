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
