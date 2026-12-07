# PRD — Web App Survei Konsumen & Simulasi Belanja Marketplace

| Atribut       | Nilai                                                    |
| ------------- | -------------------------------------------------------- |
| Nama proyek   | **Survei Konsumen — Simulasi Belanja Marketplace**       |
| Versi dokumen | **1.6** (revisi dari v1.5)                               |
| Tanggal       | 7 Desember 2026                                          |
| Status        | Siap implementasi (Ready for Development)                |
| Pembaca utama | AI coding agent (OpenCode / Codex) dan developer manusia |
| Bahasa produk | Indonesia (`id-ID`), zona waktu `Asia/Jakarta`           |

## Changelog v1.5 → v1.6

| #   | Perubahan                                                                                                                                                                                                                                                                                                                                                                    |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Pergantian stack** (perilaku tidak berubah): Express 5 + Vue 3 + PostgreSQL dengan `pg` tanpa ORM, JavaScript (ES Modules) tanpa TypeScript. §4 (stack), §8.1 (skema SQL), dan §14 (struktur, env, skrip) diganti. Aturan bisnis, algoritma katalog, format ekspor, kode error, keamanan, dan microcopy tetap. Rencana kerja: `docs/PLAN-REBUILD-EXPRESS-VUE-POSTGRES.md`. |

## Changelog v1.4 → v1.5

| #   | Perubahan                                                                                                                                                                                                                                                                                                                         |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Menambahkan **Pratinjau Responden** (§6.7, FR-A-50 s.d. FR-A-54): admin menjalankan alur responden asli dengan responden bertanda `isPreview`, bisa walau survei ditutup; data pratinjau dikecualikan dari statistik, daftar, ekspor, dan deteksi duplikat. Kolom baru `Respondent.isPreview` (§8). Keputusan pemilik 7 Des 2026. |

## Changelog v1.3 → v1.4

| #   | Perubahan                                                                                                                                                                                                                                                                                |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | §12.1 & §4: halaman **admin** memakai tema gelap **RetroWave** (navy + neon, Bebas Neue + Poppins). Halaman **responden tetap terang & netral** (Plus Jakarta Sans) agar tampilan tidak membiaskan perilaku yang diteliti. Keputusan pemilik 7 Des 2026; rincian di `docs/DECISIONS.md`. |

## Changelog v1.2 → v1.3

| #   | Perubahan                                                                                                                                                                                                                                                                          |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Menambahkan **Unggah Foto Produk Massal** di §6.5: FR-A-25 s.d. FR-A-29 (halaman admin unggah massal, pencocokan nama file = `kode_produk`, pratinjau dua langkah, opsi timpa, commit atomik, audit, rate limit).                                                                  |
| 2   | Menambahkan endpoint `POST /api/admin/products/photos/preview` dan `POST /api/admin/products/photos/commit` (token pratinjau sementara).                                                                                                                                           |
| 3   | Memperjelas `foto_url` impor produk: tetap ada tetapi **opsional**; hanya dipakai bila produk belum punya foto upload. Keputusan M5 (simpan URL referensi, tanpa mengunduh) dipertahankan dengan peringatan UI untuk link luar/Google Drive/halaman biasa (bukan gambar langsung). |
| 4   | Backlog: unggah ZIP foto massal **tidak termasuk** (risiko zip-bomb/path traversal; butuh pengamanan khusus).                                                                                                                                                                      |

## Changelog v1.1 → v1.2

| #   | Perubahan                                                                                                                                                                                      |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Menambahkan **Impor Soal (Excel/CSV)** di §6.4: FR-A-15 s.d. FR-A-19 (template unduh, pratinjau+konfirmasi, upsert/versi baru, batas 5 MB/500 baris, endpoint import template/preview/commit). |
| 2   | Penyesuaian rencana eksekusi: tugas impor soal ditambahkan di M5 (pakai ulang modul bersama `src/lib/excel/` dengan impor produk).                                                             |

## Changelog v1.0 → v1.1

| #   | Perubahan                                                                                                                                                                         |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Menambahkan **tipe kriteria produk** (`kriteria`) dan **grup produk** (`grup`) agar bisa menganalisis pilihan responden per kriteria dan per produk-sama-beda-penawaran.          |
| 2   | Menambahkan **Behavior Log** (produk dilihat, durasi, urutan keranjang, pembatalan, notifikasi saldo kurang, durasi per tahap) dan **randomisasi urutan katalog** yang tersimpan. |
| 3   | Menambahkan **integritas data**: soft delete, versi soal, snapshot harga/saldo di transaksi, tombol buka/tutup survei.                                                            |
| 4   | **Validasi saldo & checkout di server** (server-authoritative), bukan hanya state frontend.                                                                                       |
| 5   | **Autosave jawaban ke server**, kode lanjut (_resume code_) lintas perangkat, deteksi pengisian ganda (flag saja).                                                                |
| 6   | **Kualitas data Likert**: soal pengecekan perhatian, dukungan soal reverse-coded, desain mobile-first.                                                                            |
| 7   | Rasio **70:30 bisa diatur admin**, definisi unisex dijelaskan, algoritma katalog dispesifikasikan (deterministik dengan seed).                                                    |
| 8   | **Template impor Excel + pratinjau validasi** sebelum data disimpan.                                                                                                              |
| 9   | Ekspor diperluas dari 3 sheet menjadi 8 sheet. Proteksi _formula injection_ di Excel.                                                                                             |
| 10  | Stack dipilih final (tidak lagi opsional) supaya agen tidak ambigu. Ditambahkan model data, spesifikasi API, milestone, dan Definition of Done.                                   |
| —   | **Ditunda (lihat §17):** halaman persetujuan responden/consent dan ekspor teranonimisasi; Fase 0 pencarian soal & produk (memakai **data dummy** terlebih dahulu).                |

---

## 1. Ringkasan & Tujuan

### 1.1 Latar belakang

Penelitian perilaku konsumen marketplace memerlukan data dari dua sumber: **sikap/persepsi** (survei Likert) dan **perilaku nyata** (simulasi belanja dengan uang dummy). Aplikasi ini menggabungkan keduanya dalam satu alur tanpa login bagi responden.

### 1.2 Tujuan produk

1. Mengumpulkan data diri dasar responden (nama, tanggal lahir → usia, gender) tanpa login.
2. Mengumpulkan jawaban survei skala Likert 1–6 dengan pengalaman pengisian yang menarik dan tidak membosankan.
3. Mengamati perilaku belanja responden pada simulasi marketplace dengan saldo dummy yang ditentukan admin, pada katalog yang berisi produk dengan **kriteria berbeda-beda** (diskon, murah, normal, rating tinggi, terlaris, dst.).
4. Menyediakan dashboard admin untuk mengelola soal, produk, pengaturan, dan **mengekspor data siap analisis** (Excel/CSV).

### 1.3 Metrik keberhasilan (acceptance level proyek)

| Metrik                                                                             | Target                     |
| ---------------------------------------------------------------------------------- | -------------------------- |
| Alur lengkap responden (data diri → survei → belanja → struk) berjalan tanpa error | 100% pada skenario uji E2E |
| Refresh/tutup tab di tahap mana pun tidak menghilangkan jawaban/keranjang          | 100%                       |
| Saldo tidak pernah bisa negatif atau dimanipulasi dari client                      | 100% (diuji API langsung)  |
| Ekspor Excel terbuka normal di Excel/LibreOffice/Google Sheets dan kolom konsisten | Lulus                      |
| Skor Lighthouse mobile (Performance / Accessibility) halaman responden             | ≥ 85 / ≥ 90                |

---

## 2. Ruang Lingkup

### 2.1 In Scope (v1.1)

- Alur responden 4 tahap (§5).
- Dashboard admin: auth, pengaturan, CRUD soal, CRUD produk + impor Excel, daftar responden, ekspor.
- Behavior log & ekspor 8 sheet.
- Seed data dummy (soal dan produk) untuk percobaan (§15).

### 2.2 Out of Scope (ditunda / tidak dikerjakan)

- Halaman persetujuan responden (_informed consent_) dan opsi ekspor teranonimisasi.
- Pencarian/kurasi soal dan produk asli (memakai data dummy).
- Pembayaran sungguhan, ongkir, alamat, voucher, wishlist, review produk.
- Pencarian teks dan pengurutan (sort) katalog bagi responden (menghindari bias perilaku). Filter kategori boleh (P1).
- Multi-bahasa, multi-admin dengan peran berbeda, multi-survei paralel.
- Aplikasi mobile native.

---

## 3. Persona & Glosarium

| Istilah               | Definisi                                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Responden**         | Pengguna publik yang mengisi survei dan simulasi belanja. Tanpa akun/login.                                      |
| **Admin**             | Peneliti/pengelola yang login ke `/admin`. Satu peran.                                                           |
| **Saldo dummy**       | Uang simulasi (Rupiah, integer) yang diberikan ke responden, nilainya diatur admin.                              |
| **Kriteria produk**   | Label karakter penawaran produk (mis. `DISKON_BESAR`). Menjadi dimensi utama analisis.                           |
| **Grup produk**       | Kumpulan varian dari "produk yang sama" dengan penawaran berbeda (mis. kemeja flanel Alfa/Beta/Gamma).           |
| **Gender tag produk** | `PRIA`, `WANITA`, atau `UNISEX`.                                                                                 |
| **Produk dominan**    | Produk yang sesuai gender responden: untuk laki-laki = `PRIA` + `UNISEX`; untuk perempuan = `WANITA` + `UNISEX`. |
| **Produk lawan**      | Produk dengan gender tag berlawanan (laki-laki → `WANITA`; perempuan → `PRIA`).                                  |
| **Seed responden**    | Bilangan acak per responden agar katalog & urutan bisa direproduksi saat refresh.                                |

---

## 4. Keputusan Teknis (Final, v1.6)

> Agen **wajib** memakai stack berikut. Jangan mengganti library tanpa alasan tertulis di `docs/DECISIONS.md`.

| Area          | Keputusan                                                                                                                                                                                            |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Struktur      | **pnpm workspace**: `backend/` (Express), `frontend/` (Vue SPA), `shared/` (kode murni dipakai keduanya)                                                                                             |
| Bahasa        | **JavaScript (ES Modules, Node 22+)**, tanpa TypeScript. Setiap input dari luar divalidasi **Zod `.strict()`**                                                                                       |
| Backend       | **Express 5**, `helmet`, `cookie-parser`, `multer` + `sharp` (gambar), **pino** + `pino-http` (log JSON, `requestId`, redaksi PII)                                                                   |
| Database      | **PostgreSQL 16+** lewat **`pg` (node-postgres)**, SQL mentah berparameter, **tanpa ORM**. SQL hanya di `backend/src/repositories/` dan file migrasi                                                 |
| Migrasi       | File `.sql` bernomor di `backend/db/migrations/` + runner `backend/db/migrate.js` (tabel `schema_migrations`, tiap file dalam transaksi)                                                             |
| Frontend      | **Vue 3** (`<script setup>`) + **Vite**, **Vue Router 4**, **Pinia**, **@tanstack/vue-query**                                                                                                        |
| UI            | **Tailwind CSS 3.4**, **shadcn-vue** (Reka UI, mode JavaScript), **@lucide/vue** (pengganti `lucide-vue-next` yang deprecated), toast **vue-sonner**; animasi CSS (hormati `prefers-reduced-motion`) |
| Font          | **@fontsource**: Plus Jakarta Sans (responden); Bebas Neue + Poppins (khusus chunk admin)                                                                                                            |
| Validasi      | **Zod** di `shared/` (dipakai backend & frontend)                                                                                                                                                    |
| Auth admin    | Email + password, hash **bcryptjs (cost 12)**, sesi **JWT (jose) di HttpOnly cookie**                                                                                                                |
| Excel         | **exceljs** (ekspor multi-sheet streaming + impor). Jangan pakai `xlsx`/SheetJS untuk file tak tepercaya                                                                                             |
| Gambar        | Abstraksi `StorageDriver` (default: disk lokal `UPLOAD_DIR`, disajikan di `/uploads`)                                                                                                                |
| Testing       | **Vitest** + **Supertest** (backend), **Vitest** + `@vue/test-utils` (frontend), **Playwright** (E2E)                                                                                                |
| Kualitas kode | ESLint (flat config, JS + Vue), Prettier. Gerbang: `pnpm lint && pnpm test` (+ `pnpm test:e2e`)                                                                                                      |
| Rate limit    | `rate-limiter-flexible` (memori; abstraksi agar bisa Redis)                                                                                                                                          |
| Penyajian     | **Satu alamat**: produksi = satu proses Express melayani `/api`, `/uploads`, dan `frontend/dist`; dev = Vite `:5173` mem-proxy `/api` dan `/uploads` ke Express                                      |

---

## 5. Alur Responden (Public User Flow)

### 5.1 State machine

```mermaid
stateDiagram-v2
    [*] --> Landing
    Landing --> Registrasi: Mulai
    Landing --> Resume: Punya kode lanjut
    Registrasi --> SURVEYING: Data lengkap & valid (respondent dibuat)
    Resume --> SURVEYING: Status tersimpan SURVEYING
    Resume --> SHOPPING: Status tersimpan SHOPPING
    SURVEYING --> SURVEYING: Autosave tiap jawaban
    SURVEYING --> SHOPPING: Semua soal wajib terisi (validasi server)
    SHOPPING --> SHOPPING: Ubah keranjang (validasi saldo server)
    SHOPPING --> COMPLETED: Checkout berhasil
    COMPLETED --> [*]
```

Status respondent di DB: `REGISTERED` (internal, singkat) → `SURVEYING` → `SHOPPING` → `COMPLETED`. Halaman yang diakses **harus sesuai status** (server-side guard dan redirect). Responden tidak dapat kembali ke tahap sebelumnya setelah submit survei, kecuali lewat aturan di §5.4.

### 5.2 Tahap 1 — Registrasi Data Diri (tanpa login)

**Field**

| Field         | Komponen            | Aturan                                                                                                    |
| ------------- | ------------------- | --------------------------------------------------------------------------------------------------------- |
| Nama lengkap  | Text input          | Wajib, trim, 2–100 karakter, huruf/spasi/tanda baca umum                                                  |
| Tanggal lahir | Datepicker          | Wajib, tidak boleh di masa depan, usia hasil hitung harus `MIN_AGE`–`MAX_AGE` (konstanta, default 10–100) |
| Gender        | Radio besar (kartu) | Wajib: `Laki-laki` / `Perempuan`                                                                          |

**Requirement**

- **FR-R-01** Usia dihitung otomatis dari tanggal lahir berdasarkan tanggal server (`Asia/Jakarta`) dan disimpan di kolom `usia`.
- **FR-R-02** _Lengkapi yang kosong:_ jika responden menekan "Lanjut" saat ada field kosong/invalid, sistem **tidak mengirim**, menandai field yang kurang (border merah + pesan), dan fokus ke field kosong pertama. Draft isian disimpan di `localStorage` (hanya nama, tgl lahir, gender; tanpa token) sehingga refresh tidak menghapus isian.
- **FR-R-03** Respondent dibuat di server **hanya setelah** semua field valid. Server mengembalikan cookie sesi `rid` (HttpOnly, Secure di produksi, SameSite=Lax, 14 hari) dan **kode lanjut** 8 karakter (`A–Z` tanpa karakter ambigu `0 O 1 I`, format `ABCD-2345`).
- **FR-R-04** Tombol "Lanjut ke Survei" aktif hanya jika semua field valid (validasi real-time + validasi server).
- **FR-R-05** Jika survei ditutup admin (`surveyOpen = false`), landing menampilkan halaman "Survei sedang ditutup" dan registrasi baru ditolak (HTTP 403 kode `SURVEY_CLOSED`). Responden yang sudah berjalan tetap boleh menyelesaikan.
- **FR-R-06** _Landing_ memiliki tombol sekunder "Lanjutkan dengan kode" → input kode lanjut → memulihkan sesi (lihat §5.5).

### 5.3 Tahap 2 — Survei Likert 1–6

**Format**

- Skala genap 1–6, tanpa titik netral. Nilai disimpan sebagai integer 1–6.
- Label default: `1 = Sangat tidak setuju` … `6 = Sangat setuju`. Admin dapat mengubah label tiap angka **per soal** (opsional, fallback ke default).
- Soal sama untuk semua gender.

**UI/UX (mobile-first, gamified ringan)**

- **FR-S-01** Semua soal tampil sebagai **kartu bertumpuk dalam satu halaman scroll**; tiap kartu: nomor soal, teks soal, 6 tombol _pill_ besar (min. 48×48 px) dengan label ujung skala di bawahnya.
- **FR-S-02** Pill terpilih berubah warna dengan animasi singkat (scale + warna); kartu yang sudah terjawab menampilkan indikator centang.
- **FR-S-03** _Auto-advance:_ setelah memilih, halaman _smooth-scroll_ ke kartu belum terjawab berikutnya (delay ±350 ms). Nonaktif jika `prefers-reduced-motion`.
- **FR-S-04** **Sticky progress bar** di atas: teks "Soal X dari N" + persentase + bar. X = jumlah terjawab.
- **FR-S-05** **Autosave:** setiap pemilihan mengirim `PUT /api/survey/answers/:questionId` (optimistic UI; jika gagal tampil toast "Gagal menyimpan, mencoba lagi…" dan retry dengan backoff, maksimal 3 kali; indikator status simpan kecil "Tersimpan ✓" di header).
- **FR-S-06** Navigasi keyboard: pill berupa `radiogroup`; tombol angka `1–6` memilih nilai pada kartu yang sedang fokus.
- **FR-S-07** Tombol "Lanjut ke Belanja" selalu bisa ditekan. Saat ditekan: panggil `POST /api/survey/submit`. Jika ada soal kosong → batal navigasi, toast "Masih ada X soal yang belum diisi", _smooth-scroll_ ke soal kosong pertama, kartu tersebut bergetar/disorot 1,5 detik, dan seluruh soal kosong diberi tanda merah.
- **FR-S-08** Jika diaktifkan admin (`randomizeQuestionOrder`), urutan soal diacak per responden dengan seed responden dan **disimpan** di `Respondent.questionOrder` (stabil saat refresh). Soal pengecekan perhatian tidak ditaruh di posisi pertama/terakhir.

**Kualitas data**

- **FR-S-09** Mendukung `isAttentionCheck` (dengan `expectedValue`). Hasil lulus/gagal disimpan di `Respondent.attentionPassed`. **Tidak memblokir** responden; hanya flag untuk analisis.
- **FR-S-10** Mendukung `isReverseCoded` (penanda saja). Data mentah **tidak dibalik** di ekspor; penanda dicantumkan di `Kamus_Soal`.

### 5.4 Tahap 3 — Simulasi Belanja

**Layout**

- Header sticky "Dompet": tampilkan `Saldo: Rp 500.000` (sisa), jumlah item keranjang, tombol keranjang. Angka saldo beranimasi (count) saat berubah.
- Grid katalog responsif (2 kolom mobile, 3–4 desktop). Kartu produk: foto, nama, kategori, harga coret + harga diskon + lencana `-30%` (jika ada diskon), rating `★ 4.8`, `1,2rb+ terjual`, tombol "+ Keranjang".
- **Quick View Modal** saat kartu diklik: foto besar, atribut lengkap, deskripsi **hanya jika terisi** (jika kosong, tidak ada kotak kosong), kontrol kuantitas, tombol tambah.
- Keranjang: panel samping (desktop) / bottom sheet (mobile): daftar item, ubah qty, hapus, subtotal, total, sisa saldo, tombol **"Beli / Selesaikan Pembelian"**.

**Requirement**

- **FR-B-01** Katalog dibangun server-side dengan algoritma §10 pada kunjungan pertama ke tahap ini dan **disimpan** (`ProductDisplay`) sehingga refresh menampilkan katalog dan urutan yang sama.
- **FR-B-02** Saldo awal = nilai `Setting.saldoAwal` pada saat responden masuk tahap SHOPPING, **disalin (snapshot)** ke `Respondent.saldoAwal`. Perubahan setting setelahnya tidak memengaruhi responden berjalan.
- **FR-B-03** Operasi keranjang (`PUT /api/shop/cart/items/:productId`) divalidasi server: produk harus ada di katalog responden, `0 ≤ qty ≤ maxQtyPerProduct`, dan **total keranjang ≤ saldoAwal**. Jika melanggar → HTTP 422 kode `INSUFFICIENT_BALANCE`; klien menampilkan toast _"Maaf, sisa uang dummy Anda tidak mencukupi"_, produk **tidak** masuk keranjang, dan event `INSUFFICIENT_BALANCE` dicatat.
- **FR-B-04** Harga yang dipakai = `hargaDiskon` jika ada, selain itu `hargaNormal`. Harga dihitung di server dari data produk, **tidak pernah** dari input klien.
- **FR-B-05** Menambah/mengurangi/menghapus item memperbarui saldo secara real-time (optimistic UI dengan rollback bila server menolak).
- **FR-B-06** Keranjang tersimpan di server (`CartItem`), sehingga refresh/ganti perangkat dengan kode lanjut memulihkan keranjang.
- **FR-B-07** Checkout (`POST /api/shop/checkout`): keranjang minimal 1 item; ada dialog konfirmasi "Selesaikan pembelian? Setelah ini tidak bisa diubah." Operasi **idempoten** (pemanggilan ulang mengembalikan order yang sama) dan atomik dalam satu transaksi DB.
- **FR-B-08** Setelah checkout status menjadi `COMPLETED`; keranjang tidak bisa diubah lagi.
- **FR-B-09** _(P1)_ Filter kategori (chip) tanpa sorting; penggunaan filter dicatat sebagai event.
- **FR-B-10** Peringatan keluar halaman (`beforeunload`) aktif di tahap SURVEYING dan SHOPPING. Catatan: data sudah tersimpan di server; peringatan hanya UX tambahan dan bersifat _best-effort_ (teks ditentukan browser).

### 5.5 Kode lanjut & sesi

- **FR-X-01** Kode lanjut ditampilkan di header kecil pada Tahap 2–3 dengan tombol salin ("Simpan kode ini jika ingin melanjutkan di perangkat lain").
- **FR-X-02** `POST /api/respondents/resume` menerima kode, memverifikasi, mengeluarkan cookie sesi baru. Rate limit ketat (5 percobaan/menit/IP) untuk mencegah tebak kode.
- **FR-X-03** Sesi `COMPLETED` yang dibuka lagi langsung menampilkan halaman struk (read-only).
- **FR-X-04** _Deteksi pengisian ganda:_ simpan `ipHash` dan `uaHash` (SHA-256 + salt dari env). Jika kombinasi sama muncul pada lebih dari 1 respondent, set `dupFlag = true` pada semuanya (tidak memblokir; hanya penanda untuk admin).

### 5.6 Tahap 4 — Selesai (Thank You + Struk)

- Ringkasan struk: saldo awal, total belanja, sisa saldo, daftar item (nama, qty, harga satuan, subtotal), waktu transaksi.
- Pesan terima kasih atas partisipasi penelitian.
- Tidak ada tombol untuk mengulang survei.

---

## 6. Dashboard Admin (`/admin`)

### 6.1 Autentikasi & proteksi

- **FR-A-01** Semua rute `/admin/**` dan `/api/admin/**` (kecuali login) dilindungi middleware; tanpa sesi valid → redirect `/admin/login` (halaman) atau 401 (API).
- **FR-A-02** Login email + password. Setelah 5 kegagalan beruntun akun terkunci 15 menit (`lockedUntil`). Rate limit per IP.
- **FR-A-03** **Admin seeder:** akun awal dibuat dari env `ADMIN_EMAIL` dan `ADMIN_PASSWORD` saat `pnpm db:seed`. **Dilarang** hardcode password default di repo. `mustChangePassword = true` memaksa ganti password pada login pertama.
- **FR-A-04** Menu ganti password (minimal 10 karakter, validasi password lama).
- **FR-A-05** Cookie sesi admin HttpOnly, Secure (produksi), SameSite=Lax, kedaluwarsa 8 jam. Semua request mutasi memverifikasi header `Origin` (proteksi CSRF).

### 6.2 Dashboard ringkas

Kartu statistik: total responden, per status, selesai, rata-rata durasi, jumlah `dupFlag`, jumlah gagal attention check, status survei (buka/tutup). Grafik sederhana opsional (responden per hari).

### 6.3 Pengaturan (`Setting`, satu baris)

| Pengaturan               | Default | Keterangan                                   |
| ------------------------ | ------- | -------------------------------------------- |
| `saldoAwal`              | 500000  | Rp, integer ≥ 0                              |
| `catalogSize`            | 20      | Jumlah produk yang ditampilkan per responden |
| `dominantRatio`          | 70      | Persen produk dominan (0–100)                |
| `maxQtyPerProduct`       | 5       | Batas kuantitas per produk                   |
| `surveyOpen`             | true    | Tombol buka/tutup survei                     |
| `randomizeQuestionOrder` | false   | Acak urutan soal per responden               |
| `randomizeCatalogOrder`  | true    | Acak urutan tampil katalog per responden     |

Setiap perubahan dicatat (audit sederhana: siapa, kapan, nilai lama → baru) di `AuditLog`.

### 6.4 Manajemen Soal (CRUD + Impor)

- **FR-A-10** Tambah, edit, nonaktifkan/hapus (soft delete), urutkan (drag-and-drop + tombol naik/turun). Input manual CRUD tetap ada dan berdampingan dengan impor.
- **FR-A-11** Field: teks soal, label skala 1–6 (opsional), `isReverseCoded`, `isAttentionCheck` + `expectedValue` (1–6), aktif/nonaktif.
- **FR-A-12** **Versi soal:** jika soal sudah memiliki jawaban dan teksnya diubah, sistem membuat **versi baru** (baris baru dengan `code` sama, `version + 1`), versi lama `isCurrent = false`. Jawaban lama tetap menunjuk versi lama. Kode soal (`Q01`, `Q02`, …) stabil dan dipakai sebagai nama kolom ekspor.
- **FR-A-13** Soal yang sudah punya jawaban **tidak pernah dihapus permanen** (hanya soft delete / nonaktif). Peringatan jelas ditampilkan sebelum nonaktif.
- **FR-A-14** Perubahan soal dikunci saat ada responden berstatus `SURVEYING`/`SHOPPING`? **Tidak dikunci**, tetapi tampilkan peringatan; rekomendasi: tutup survei lebih dulu.

**Impor massal soal (Excel `.xlsx` / CSV)**

- **FR-A-15** Tombol "Unduh template" menghasilkan file `.xlsx` dengan header standar, satu baris contoh, dan sheet "Petunjuk" (aturan + contoh). Kolom template:

  | Kolom                | Wajib       | Aturan                                                                                                                     |
  | -------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------- |
  | `kode_soal`          | Tidak       | Opsional. Kosong = soal baru dengan kode otomatis berikutnya (`Q01`, `Q02`, ...). Terisi = perbarui soal aktif berkode itu |
  | `teks_soal`          | Ya          | Teks soal, maks 500 karakter                                                                                               |
  | `label_1`..`label_6` | Tidak       | Label skala opsional (mis. "Sangat tidak setuju" s.d. "Sangat setuju")                                                     |
  | `reverse_coded`      | Tidak       | `ya`/`tidak` (default `tidak`)                                                                                             |
  | `attention_check`    | Tidak       | `ya`/`tidak` (default `tidak`)                                                                                             |
  | `nilai_diharapkan`   | Kondisional | Wajib integer 1–6 bila `attention_check = ya`; kosong bila bukan attention check                                           |
  | `aktif`              | Tidak       | `ya`/`tidak` (default `ya`)                                                                                                |

- **FR-A-16** Alur 2 langkah: (1) **Unggah & pratinjau** → server mem-parse dan memvalidasi per baris, mengembalikan ringkasan (jumlah baru/diubah, error per baris dengan nomor baris, peringatan teks ganda dan ketiadaan attention check); **tidak ada data disimpan**. (2) **Konfirmasi** → simpan baris valid. Admin dapat memilih "Batalkan" atau "Simpan hanya baris valid".
- **FR-A-17** Urutan soal mengikuti urutan baris file; soal baru ditambahkan di akhir. Soal yang tidak ada di file **TIDAK** dihapus/dinonaktifkan.
- **FR-A-18** Soal yang sudah ada dan teksnya berubah: bila sudah punya jawaban → buat **versi baru** (code sama, `version + 1`, versi lama `isCurrent = false`); bila belum punya jawaban → update langsung. Perubahan dicatat di `AuditLog`.
- **FR-A-19** Endpoint: `GET /api/admin/questions/import/template`, `POST /api/admin/questions/import/preview`, `POST /api/admin/questions/import/commit` (memakai `importToken` sementara, transaksi tunggal). Batas: 5 MB, 500 baris, hanya sheet pertama, format `.xlsx`/`.csv`, parsing dengan `exceljs`, sel dibaca sebagai data (bukan formula).

### 6.5 Manajemen Produk (CRUD + Impor)

- **FR-A-20** Form: kode produk (unik), grup produk, nama, kategori, tag gender, harga normal, harga diskon (opsional, harus < harga normal), rating (0.0–5.0, 1 desimal), jumlah terjual, tipe kriteria, foto, deskripsi (opsional), aktif.
- **FR-A-21** Lencana diskon dihitung otomatis: `round((1 - diskon/normal) * 100)`.
- **FR-A-22** Upload foto: jpg/png/webp, maks 2 MB, verifikasi tipe lewat _magic bytes_ (bukan hanya ekstensi), nama file di-generate acak, dimensi dinormalisasi (maks 1200 px sisi panjang). Jika tanpa foto → placeholder.
- **FR-A-23** Tabel produk: pencarian, filter (kategori, gender tag, kriteria, grup, aktif), pagination. Ringkasan komposisi (jumlah per gender tag & per kriteria) di atas tabel.
- **FR-A-24** Produk yang pernah tampil/dibeli responden **tidak dihapus permanen** (soft delete).

**Unggah foto massal**

- **FR-A-25** Halaman admin "Unggah foto massal" (di area Produk): admin dapat memilih/menyeret **banyak file sekaligus**. Batas: **maks 100 file per unggahan**, **maks 2 MB per file**, format **jpg/png/webp**. Setiap file diverifikasi lewat _magic bytes_ (bukan hanya ekstensi), nama file di penyimpanan di-generate acak, dan dimensi dinormalisasi (sisi terpanjang maks 1200 px) melalui `StorageDriver`.
- **FR-A-26** Pencocokan otomatis: **nama file tanpa ekstensi** (case-insensitive, trim spasi) dicocokkan dengan `kode_produk`. Pratinjau **dua langkah** sebelum menyimpan menampilkan: (a) daftar **cocok** (thumbnail + kode + nama produk), (b) **tidak ada produknya** (kode tidak ditemukan), (c) **gagal validasi** (alasan jelas: bukan gambar/ukuran/format), (d) produk yang **sudah punya foto**. **Tidak ada yang tersimpan** sebelum admin konfirmasi.
- **FR-A-27** Opsi **"Timpa foto yang sudah ada"** (default **mati**). Commit menyimpan tautan DB dalam **satu transaksi**; bila penulisan file gagal, file yang sudah terlanjur ditulis dibersihkan (tidak ada file yatim/orphan).
- **FR-A-28** Aksi dicatat di `AuditLog` (siapa, kapan, jumlah cocok/ditimpa/gagal). Endpoint dilindungi guard admin + verifikasi Origin + rate limit seperti endpoint admin lain.
- **FR-A-29** Endpoint: `POST /api/admin/products/photos/preview` (unggah & validasi, kembalikan ringkasan + `importToken` pratinjau sementara) dan `POST /api/admin/products/photos/commit` (body `{importToken, overwriteExisting:boolean}`).

**Impor massal (Excel `.xlsx` / CSV)**

- **FR-A-30** Tombol "Unduh template" menghasilkan file dengan header standar dan satu baris contoh + sheet "Petunjuk" (daftar nilai valid).
- **FR-A-31** Alur 2 langkah: (1) **Unggah & pratinjau** → server mem-parse, memvalidasi per baris, mengembalikan ringkasan (baris valid, error per baris dengan nomor baris + pesan, baris baru vs update); **tidak ada data disimpan**. (2) **Konfirmasi** → simpan semua baris valid dalam satu transaksi. Jika ada error, admin dapat memilih "Batalkan" atau "Simpan hanya baris valid".
- **FR-A-32** Upsert berdasarkan `kode_produk`.
- **FR-A-33** Batas: 5 MB, 2.000 baris, hanya sheet pertama.

Kolom template impor:

| Kolom            | Wajib | Aturan                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `kode_produk`    | Ya    | Unik, `[A-Za-z0-9_-]`, maks 30                                                                                                                                                                                                                                                                                                                                                                                     |
| `grup_produk`    | Ya    | Teks/kode grup varian                                                                                                                                                                                                                                                                                                                                                                                              |
| `nama_produk`    | Ya    | Maks 150                                                                                                                                                                                                                                                                                                                                                                                                           |
| `kategori`       | Ya    | Teks bebas (mis. Fashion, Parfum, Elektronik, F&B, Perawatan Tubuh)                                                                                                                                                                                                                                                                                                                                                |
| `tag_gender`     | Ya    | `pria` / `wanita` / `unisex`                                                                                                                                                                                                                                                                                                                                                                                       |
| `harga_normal`   | Ya    | Integer > 0                                                                                                                                                                                                                                                                                                                                                                                                        |
| `harga_diskon`   | Tidak | Integer, 0 < x < harga_normal                                                                                                                                                                                                                                                                                                                                                                                      |
| `rating`         | Ya    | 0–5, boleh 1 desimal                                                                                                                                                                                                                                                                                                                                                                                               |
| `jumlah_terjual` | Ya    | Integer ≥ 0                                                                                                                                                                                                                                                                                                                                                                                                        |
| `tipe_kriteria`  | Ya    | Salah satu nilai di §8.2 (case-insensitive)                                                                                                                                                                                                                                                                                                                                                                        |
| `foto_url`       | Tidak | URL https referensi (opsional). **Hanya dipakai bila produk belum punya foto upload**. v1.1/v1.3: cukup **simpan URL referensi** tanpa mengunduh (keputusan M5, lihat `docs/DECISIONS.md`). Tampilkan peringatan di UI impor bahwa link luar tidak dijamin permanen dan link Google Drive/halaman biasa **bukan** URL gambar langsung (tampilkan status/peringatan ini di pratinjau impor bila `foto_url` terisi). |
| `deskripsi`      | Tidak | Maks 1000                                                                                                                                                                                                                                                                                                                                                                                                          |
| `aktif`          | Tidak | `ya`/`tidak`, default `ya`                                                                                                                                                                                                                                                                                                                                                                                         |

### 6.6 Responden & Ekspor

- **FR-A-40** Tabel responden: ID, nama, usia, gender, status, waktu mulai/selesai, durasi, flag (`dupFlag`, `attentionPassed = false`), tombol detail (jawaban, katalog tampil, keranjang/transaksi, timeline event).
- **FR-A-41** Filter status/gender/tanggal, pencarian nama, sortir, pagination server-side.
- **FR-A-42** Tombol **Ekspor Excel** (`.xlsx`, 8 sheet, §11) dengan opsi filter (hanya `COMPLETED` / semua) dan **CSV per sheet** (`?format=csv&sheet=...`) sebagai P1.
- **FR-A-43** **Zona bahaya:** "Hapus data uji coba" — menghapus responden dan seluruh data turunannya (jawaban, katalog, keranjang, order, event). Memerlukan mengetik kata `HAPUS` dan password admin. Dicatat di `AuditLog`. Tidak menghapus soal/produk/setting.

### 6.7 Pratinjau Responden (v1.5)

- **FR-A-50** Menu admin **Pratinjau** (`/admin/pratinjau`): admin menjalankan **halaman & API responden yang asli** (`/mulai` → `/survei` → `/belanja` → `/selesai`) sebagai responden bertanda `isPreview = true`. Tidak ada salinan UI terpisah.
- **FR-A-51** Pratinjau aktif hanya bila cookie `preview_mode` **dan** sesi admin valid. Pratinjau boleh mendaftar walau `surveyOpen = false`, sehingga alur aman adalah: tutup survei → ubah soal/produk/setting → pratinjau → buka survei.
- **FR-A-52** Responden pratinjau **dikecualikan** dari dashboard, daftar responden, ekspor (semua sheet, termasuk kolom soal), hitungan responden aktif, dan deteksi duplikat (tidak menandai maupun ditandai `dupFlag`). Detail per responden tetap bisa dibuka dari menu Pratinjau.
- **FR-A-53** Layar responden menampilkan penanda melayang "Pratinjau" di tepi kiri (tidak menggeser tata letak, tidak menutupi kontrol) dengan tombol **Keluar pratinjau** (`POST /api/preview/stop`, menghapus cookie pratinjau dan sesi responden).
- **FR-A-54** **Hapus data pratinjau** (`POST /api/admin/preview/purge`, wajib mengetik `HAPUS`) menghapus hanya responden `isPreview = true` beserta turunannya, dicatat di `AuditLog`. Endpoint admin lain: `POST /api/admin/preview/start`, `GET /api/admin/preview/respondents`.

---

## 7. Aturan Bisnis (BR)

| ID    | Aturan                                                                                                                                                                                                                                                                                                                                            |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BR-01 | Skala Likert selalu integer 1–6.                                                                                                                                                                                                                                                                                                                  |
| BR-02 | Responden hanya bisa masuk SHOPPING jika semua soal **aktif & berlaku** untuknya terjawab (cek di server).                                                                                                                                                                                                                                        |
| BR-03 | Total keranjang tidak boleh melebihi `Respondent.saldoAwal` dalam kondisi apa pun.                                                                                                                                                                                                                                                                |
| BR-04 | Harga satuan = `hargaDiskon ?? hargaNormal` dari data server saat operasi dilakukan; pada checkout harga **dibekukan** ke `OrderItem`.                                                                                                                                                                                                            |
| BR-05 | Satu respondent hanya punya **satu** order (unique `respondentId`).                                                                                                                                                                                                                                                                               |
| BR-06 | Checkout membutuhkan ≥ 1 item.                                                                                                                                                                                                                                                                                                                    |
| BR-07 | Katalog responden tidak berubah setelah dibuat, meskipun admin mengubah produk. Harga di kartu yang tampil dibaca dari produk saat itu, tetapi untuk analisis, snapshot disimpan di `ProductDisplay.snapshot` dan `OrderItem`. Jika produk dinonaktifkan setelah dibuatkan katalog, produk tetap tampil untuk responden yang sudah punya katalog. |
| BR-08 | Perubahan `Setting` hanya berlaku untuk responden yang **belum** memicu snapshot terkait (saldo: saat masuk SHOPPING; katalog: saat pertama kali membuka katalog).                                                                                                                                                                                |
| BR-09 | Unisex dihitung sebagai produk dominan bagi **kedua** gender.                                                                                                                                                                                                                                                                                     |
| BR-10 | `Kriteria_Dominan_Terbeli` / `Kategori_Dominan_Terbeli` = nilai dengan total qty terbanyak; seri → dipilih yang nilai belanjanya (Rp) lebih besar; seri lagi → urut alfabet.                                                                                                                                                                      |
| BR-11 | Uang disimpan sebagai integer Rupiah. Tidak ada float untuk uang.                                                                                                                                                                                                                                                                                 |
| BR-12 | Rating disimpan `Decimal(2,1)`. Jumlah terjual ditampilkan ringkas (`1,2rb+`, `15rb+`) hanya di UI; data asli disimpan integer.                                                                                                                                                                                                                   |

---

## 8. Model Data

### 8.1 Skema SQL (v1.6)

Skema ada di `backend/db/migrations/001_init.sql` (sama dengan Lampiran A di `docs/PLAN-REBUILD-EXPRESS-VUE-POSTGRES.md`). Perubahan skema hanya lewat file migrasi bernomor baru; file lama tidak diedit.

| Model (nama domain) | Tabel              | Catatan                                                                                                                   |
| ------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `AdminUser`         | `admin_users`      | email unik, `must_change_password`, `failed_login_count`, `locked_until`                                                  |
| `Setting`           | `settings`         | satu baris (`id = 1`), default §15.1                                                                                      |
| `AuditLog`          | `audit_logs`       | `id` BIGINT identity, `detail` JSONB                                                                                      |
| `Question`          | `questions`        | unik (`code`, `version`); urutan di kolom `sort_order` (domain: `order`)                                                  |
| `Respondent`        | `respondents`      | `id` UUID, `seq` identity (ID_Responden `R-00042`), `token_hash`/`resume_code` unik, `question_order` JSONB, `is_preview` |
| `Answer`            | `answers`          | unik (`respondent_id`, `question_id`), `value` 1–6 (CHECK)                                                                |
| `Product`           | `products`         | `kode` unik (case-sensitive), `rating` NUMERIC(2,1), `harga_diskon < harga_normal` (CHECK)                                |
| `ProductDisplay`    | `product_displays` | unik (`respondent_id`, `product_id`) dan (`respondent_id`, `position`), `snapshot` JSONB                                  |
| `CartItem`          | `cart_items`       | unik (`respondent_id`, `product_id`), `add_seq`                                                                           |
| `Order`             | `orders`           | `respondent_id` unik (BR-05), CHECK `sisa_saldo = saldo_awal - total_belanja`                                             |
| `OrderItem`         | `order_items`      | snapshot harga & atribut produk saat checkout                                                                             |
| `BehaviorEvent`     | `behavior_events`  | `id` BIGINT identity, indeks (`respondent_id`, `server_ts`)                                                               |

Konvensi: nama tabel/kolom **snake_case**; repository memetakan ke nama domain **camelCase** (`saldo_awal` → `saldoAwal`) sehingga nama di PRD ini tetap berlaku. Semua waktu `TIMESTAMPTZ` (UTC), uang `INTEGER` Rupiah, `ON DELETE CASCADE` dari `respondents` ke seluruh data turunannya.

### 8.2 Nilai `ProductCriteria`

| Nilai                        | Makna                                               |
| ---------------------------- | --------------------------------------------------- |
| `DISKON_BESAR`               | Ada harga diskon signifikan (≥ 30%)                 |
| `HARGA_MURAH`                | Harga normal rendah dibanding varian lain di grup   |
| `HARGA_NORMAL`               | Harga rata-rata, tanpa diskon, rating/terjual biasa |
| `RATING_TINGGI_HARGA_NORMAL` | Rating ≥ 4.8 pada harga normal                      |
| `TERLARIS`                   | Jumlah terjual sangat besar (≥ 8.000)               |
| `PREMIUM_MAHAL`              | Harga tinggi dengan rating tinggi                   |
| `LAINNYA`                    | Kriteria lain (ekstensi di masa depan)              |

> Menambah kriteria baru = tambah nilai enum + migrasi + update template impor & kamus produk.

---

## 9. Spesifikasi API

**Konvensi:** JSON, UTF-8. Sukses: `200/201` + body data. Error: `{"error":{"code":"STRING_CODE","message":"Pesan ramah (id)","details":{...}}}`. Semua input divalidasi Zod. Semua endpoint publik non-registrasi memerlukan cookie sesi `rid` yang valid.

### 9.1 Publik (responden)

| Method & Path                         | Fungsi                                                | Catatan                                                                                                                                                    |
| ------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/respondents`               | Registrasi                                            | Body: `nama`, `tanggalLahir (YYYY-MM-DD)`, `gender`. Respon: profil + `resumeCode`; set cookie. 403 `SURVEY_CLOSED`. Rate limit 10/menit/IP                |
| `POST /api/respondents/resume`        | Pulihkan sesi                                         | Body: `resumeCode`. 404 `INVALID_CODE`. Rate limit 5/menit/IP                                                                                              |
| `GET /api/me`                         | Profil, status, `nextRoute`, progres                  | Dipakai guard halaman                                                                                                                                      |
| `GET /api/survey/questions`           | Soal (urutan responden) + jawaban tersimpan + progres | Hanya status `SURVEYING`; mencatat `surveyStartedAt` pertama kali                                                                                          |
| `PUT /api/survey/answers/:questionId` | Simpan/ubah jawaban                                   | Body `{value:1..6}`; idempoten; hanya `SURVEYING`                                                                                                          |
| `POST /api/survey/submit`             | Selesaikan survei                                     | 422 `INCOMPLETE_SURVEY` + `details.missingQuestionIds`; sukses → `SHOPPING`, set `saldoAwal`, hitung `attentionPassed`                                     |
| `GET /api/shop/catalog`               | Katalog responden                                     | Pertama kali: generate & simpan `ProductDisplay` (transaksi). Hanya `SHOPPING`                                                                             |
| `GET /api/shop/cart`                  | Keranjang + ringkasan saldo                           |                                                                                                                                                            |
| `PUT /api/shop/cart/items/:productId` | Set qty (0 = hapus)                                   | Body `{qty}`; 422 `INSUFFICIENT_BALANCE` / `QTY_EXCEEDS_LIMIT` / `PRODUCT_NOT_IN_CATALOG`                                                                  |
| `POST /api/shop/checkout`             | Checkout                                              | Idempoten; 422 `EMPTY_CART`                                                                                                                                |
| `GET /api/shop/receipt`               | Struk                                                 | Hanya `COMPLETED`                                                                                                                                          |
| `POST /api/events`                    | Kirim batch event perilaku                            | Body `{events:[{type, productId?, qty?, durationMs?, meta?, clientTs}]}`, maks 50 per batch, divalidasi enum; diabaikan diam-diam jika status tidak sesuai |

### 9.2 Admin (`/api/admin/...`, wajib sesi admin)

| Path                                                                          | Fungsi                                                                                         |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `POST auth/login`, `POST auth/logout`, `POST auth/change-password`            | Autentikasi                                                                                    |
| `GET/PUT settings`                                                            | Baca/ubah pengaturan (+ audit)                                                                 |
| `GET stats`                                                                   | Statistik dashboard                                                                            |
| `GET/POST questions`, `PUT/DELETE questions/:id`, `POST questions/reorder`    | CRUD soal + versi + reorder                                                                    |
| `GET/POST products`, `GET/PUT/DELETE products/:id`, `POST products/:id/photo` | CRUD produk + foto                                                                             |
| `GET products/import/template`                                                | Unduh template                                                                                 |
| `POST products/import/preview`                                                | Unggah & validasi (tanpa simpan), kembalikan `importToken` sementara                           |
| `POST products/import/commit`                                                 | Body `{importToken, mode:"all"\|"validOnly"}`                                                  |
| `POST products/photos/preview`                                                | Unggah foto massal & pratinjau pencocokan (tanpa simpan), kembalikan `importToken` sementara   |
| `POST products/photos/commit`                                                 | Body `{importToken, overwriteExisting:boolean}` (commit atomik tautan DB + cleanup file yatim) |
| `GET respondents`, `GET respondents/:id`                                      | Daftar & detail                                                                                |
| `GET export?scope=completed\|all&format=xlsx\|csv&sheet=...`                  | Ekspor                                                                                         |
| `POST danger/purge-respondents`                                               | Hapus data uji coba (konfirmasi + password)                                                    |

---

## 10. Algoritma Katalog (Gender 70:30, Deterministik)

**Input:** `respondent.gender`, `respondent.seed`, `Setting.catalogSize (N)`, `Setting.dominantRatio (R)`, daftar produk aktif.

1. **Pool:**
   - `dominantPool` = produk aktif dengan tag `UNISEX` + tag sesuai gender (laki-laki → `PRIA`; perempuan → `WANITA`).
   - `oppositePool` = produk aktif dengan tag lawan.
2. **Kuota:** `Qd = round(N × R / 100)`, `Qo = N − Qd`. Jika salah satu pool lebih kecil dari kuotanya, sisa kuota diambil dari pool lainnya dan dicatat peringatan di log server (`console.warn` terstruktur).
3. **Pemilihan berbasis grup** (agar skenario "produk sama, penawaran berbeda" muncul): untuk tiap pool, kelompokkan produk per `grup`, acak urutan grup dengan PRNG ber-seed (`mulberry32(seed)`), lalu ambil grup berturut-turut sampai kuota terpenuhi:
   - Ambil seluruh varian grup selama tidak melebihi sisa kuota.
   - Jika sisa kuota lebih kecil dari ukuran grup, ambil sebagian varian (acak ber-seed) asalkan hasilnya ≥ 2 varian; jika sisa kuota = 1, ambil 1 produk dari grup yang paling sedikit terwakili.
4. **Urutan tampil:** jika `randomizeCatalogOrder` aktif → acak seluruh produk terpilih (seed responden); jika tidak → urut sesuai `id` produk. Varian satu grup **tidak** dijajarkan berurutan (hindari "blok" yang mencolok), kecuali hanya ada satu grup.
5. **Persist:** simpan ke `ProductDisplay` (`position`, `isDominant`, `snapshot`) dalam satu transaksi. Pemanggilan berikutnya hanya membaca.
6. **Properti yang wajib terpenuhi (diuji unit):**
   - Seed sama + data produk sama ⇒ katalog dan urutan identik.
   - Jumlah produk = `min(N, total produk aktif)`.
   - Proporsi dominan : lawan sesuai kuota (±0 bila pool cukup).
   - Tidak ada produk duplikat.
   - Setiap grup terpilih memuat ≥ 2 varian bila memungkinkan.

---

## 11. Spesifikasi Ekspor Excel

File: `survei-konsumen_YYYYMMDD-HHmm.xlsx`. Waktu dalam WIB, format `YYYY-MM-DD HH:mm:ss`. Header baris 1 dibekukan (freeze pane) dan di-autofilter. Lebar kolom otomatis wajar.

**Proteksi formula injection:** setiap sel string yang diawali `=`, `+`, `-`, `@`, tab, atau CR **wajib** diberi awalan `'` (atau ditulis sebagai string eksplisit) pada ekspor Excel maupun CSV.

| #   | Nama sheet            | Isi / kolom                                                                                                                                                                                                                                           |
| --- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `Data_Responden`      | `ID_Responden`, `Nama`, `Tanggal_Lahir`, `Usia`, `Gender`, `Status`, `Waktu_Mulai`, `Waktu_Selesai_Survei`, `Waktu_Selesai`, `Durasi_Menit`, `Durasi_Survei_Menit`, `Durasi_Belanja_Menit`, `Lulus_Attention_Check`, `Flag_Duplikat`                  |
| 2   | `Jawaban_Likert`      | `ID_Responden`, `Soal_Q01`, `Soal_Q02`, … `Soal_Qn` (nilai 1–6 mentah; kosong bila tidak dijawab)                                                                                                                                                     |
| 3   | `Transaksi_Belanja`   | `ID_Responden`, `Saldo_Awal`, `Total_Belanja`, `Sisa_Saldo`, `Jumlah_Item_Dibeli`, `Daftar_Produk_Dibeli` (format `Nama x qty; ...`), `Kategori_Dominan_Terbeli`, `Kriteria_Dominan_Terbeli`, `Jumlah_Notif_Saldo_Kurang`                             |
| 4   | `Detail_Item_Belanja` | Satu baris per item: `ID_Responden`, `Kode_Produk`, `Grup_Produk`, `Nama_Produk`, `Kategori`, `Tag_Gender`, `Kriteria`, `Harga_Normal`, `Harga_Final`, `Qty`, `Subtotal`, `Urutan_Ditambah_Ke_Keranjang`, `Produk_Dominan_Untuk_Responden` (Ya/Tidak) |
| 5   | `Log_Perilaku`        | `ID_Responden`, `Waktu`, `Tipe_Event`, `Kode_Produk`, `Qty`, `Durasi_Ms`, `Meta`                                                                                                                                                                      |
| 6   | `Katalog_Ditampilkan` | `ID_Responden`, `Posisi`, `Kode_Produk`, `Grup_Produk`, `Tag_Gender`, `Kriteria`, `Dominan` (Ya/Tidak), `Harga_Normal`, `Harga_Diskon`, `Dilihat_Detail` (Ya/Tidak), `Dibeli` (Ya/Tidak)                                                              |
| 7   | `Kamus_Soal`          | `Kode`, `Versi`, `Teks`, `Label_1..Label_6`, `Reverse_Coded`, `Attention_Check`, `Nilai_Diharapkan`, `Aktif`                                                                                                                                          |
| 8   | `Kamus_Produk`        | `Kode_Produk`, `Grup`, `Nama`, `Kategori`, `Tag_Gender`, `Kriteria`, `Harga_Normal`, `Harga_Diskon`, `Rating`, `Jumlah_Terjual`, `Aktif`                                                                                                              |

`ID_Responden` = `"R-" + seq` dengan padding 5 digit (mis. `R-00042`). Ekspor harus memakai _streaming/batch_ agar aman untuk ≥ 5.000 responden.

---

## 12. Spesifikasi UI/UX

### 12.1 Prinsip

- **Mobile-first** (target utama layar 360–430 px), lalu tablet/desktop. Semua area sentuh ≥ 44 px.
- Bahasa santai-sopan, singkat. Tidak ada jargon.
- Desain modern: kartu `rounded-2xl`, bayangan lembut, ruang putih lega, satu warna aksen utama + warna semantik (sukses/peringatan/bahaya). **Halaman responden: mode terang saja** (mode gelap responden = backlog).
- **Halaman admin (`/admin/**`) memakai tema gelap RetroWave** (v1.4): latar navy, aksen neon pink/ungu/biru, font Bebas Neue (judul) + Poppins (isi), dimuat hanya di layout admin. Warna disesuaikan agar lolos WCAG 2.1 AA (dicek otomatis oleh `e2e/theme.spec.ts`). Tema admin tidak boleh bocor ke halaman responden agar tampilan tidak membiaskan perilaku belanja.
- Animasi halus (150–300 ms), dihormati `prefers-reduced-motion`.
- Aksesibilitas WCAG 2.1 AA: kontras, fokus terlihat, label form, `aria-live` untuk toast & saldo, urutan tab logis.

### 12.2 Halaman responden

| Rute       | Konten                                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------------------- |
| `/`        | Landing: judul, deskripsi singkat estimasi waktu (mis. "±10 menit"), tombol "Mulai", tautan "Lanjutkan dengan kode" |
| `/mulai`   | Form data diri (kartu tunggal, gender sebagai 2 kartu radio besar)                                                  |
| `/survei`  | Kartu Likert, sticky progress, indikator "Tersimpan", kode lanjut                                                   |
| `/belanja` | Header dompet sticky, grid katalog, quick view modal, keranjang, dialog konfirmasi                                  |
| `/selesai` | Struk + ucapan terima kasih                                                                                         |
| `/ditutup` | Survei ditutup                                                                                                      |

Guard: akses rute yang tidak sesuai status → redirect ke `nextRoute` dari `/api/me`.

### 12.3 Halaman admin

`/admin/login`, `/admin` (dashboard), `/admin/pengaturan`, `/admin/soal`, `/admin/produk` (+ `/impor`), `/admin/responden` (+ detail), `/admin/akun` (ganti password). Layout sidebar, tabel dengan shadcn `DataTable`, dialog konfirmasi untuk aksi destruktif, toast sukses/gagal.

### 12.4 Microcopy kunci

- Saldo kurang: _"Maaf, sisa uang dummy Anda tidak mencukupi."_
- Soal terlewat: _"Masih ada {n} soal yang belum diisi."_
- Konfirmasi checkout: _"Selesaikan pembelian? Setelah ini keranjang tidak bisa diubah."_
- Tutup tab: pesan bawaan browser (tidak bisa dikustomisasi).

---

## 13. Kebutuhan Non-Fungsional

### 13.1 Keamanan

1. Semua endpoint admin dilindungi sesi admin; uji otomatis memastikan 401 tanpa sesi.
2. Validasi input Zod di setiap endpoint; tolak field tak dikenal (`strict`).
3. Token sesi responden: 32 byte acak (CSPRNG); di DB hanya disimpan **hash SHA-256**. Cookie HttpOnly.
4. Rate limiting: registrasi, resume, login admin, ekspor (maks 5/menit), impor.
5. Header keamanan: CSP ketat, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options/ frame-ancestors`, HSTS (produksi).
6. Upload: cek magic bytes, batas ukuran, nama acak, tidak mengeksekusi/menyajikan tipe selain gambar.
7. Impor Excel: batas ukuran/baris, tanpa mengeksekusi makro/formula; nilai sel dibaca sebagai teks/angka.
8. Ekspor: proteksi formula injection (§11).
9. Log server tidak boleh memuat nama/tanggal lahir responden; gunakan `ID_Responden`.
10. `.env` tidak boleh di-commit; sediakan `.env.example`.
11. Seluruh perhitungan uang di server memakai integer.

### 13.2 Performa

- LCP halaman responden < 2,5 dtk pada jaringan 4G (gambar produk lazy-load, `next/image`, ukuran responsif).
- Endpoint publik p95 < 300 ms pada beban 50 responden bersamaan.
- Event perilaku dikirim **batch** (tiap ≤ 5 dtk atau 20 event, plus `navigator.sendBeacon` saat `visibilitychange`/`pagehide`).
- Indeks DB sesuai §8.1; query daftar responden server-side pagination.

### 13.3 Keandalan & integritas

- Operasi multi-langkah (registrasi, submit survei, generate katalog, checkout, impor commit, purge) dalam **transaksi DB**.
- Operasi bersifat **idempoten** (jawaban, checkout, generate katalog).
- Konkurensi keranjang: gunakan transaksi + `SELECT ... FOR UPDATE` pada respondent (atau penguncian setara) saat menghitung total agar dua request bersamaan tidak melewati saldo.
- Backup: dokumentasikan perintah `pg_dump` di README.

### 13.4 Observabilitas

- Logging terstruktur (JSON) untuk error server dengan `requestId`.
- Endpoint `GET /api/health` (cek DB).

### 13.5 Kompatibilitas

Chrome, Safari (iOS 15+), Firefox, Edge — dua versi mayor terakhir. Android Chrome dan iOS Safari wajib diuji.

---

## 14. Struktur Proyek, Env, & Skrip (v1.6)

```
survei-konsumen/
├─ PRD.md  AGENTS.md  docs/ (DECISIONS.md, PLAN-REBUILD-EXPRESS-VUE-POSTGRES.md)
├─ docker-compose.yml  .env.example  package.json  pnpm-workspace.yaml  eslint.config.js
├─ e2e/                         # Playwright
├─ shared/src/                  # validators/ (Zod), constants, error-codes, money, format, age
├─ backend/
│  ├─ db/  migrations/*.sql  migrate.js  reset.js  seed.js  seed-demo.js
│  ├─ uploads/                  # git-ignored
│  └─ src/  app.js  server.js  config/  db/  repositories/  middleware/  routes/
│           controllers/  services/  lib/  tests/
└─ frontend/
   ├─ public/placeholder-product.svg
   └─ src/  router/  api/  stores/  composables/  lib/  styles/  components/  layouts/  pages/
```

Lapisan backend: `route → middleware → controller → service → repository → PostgreSQL`. `backend` dan `frontend` tidak saling mengimpor; kode bersama hanya lewat `@survei/shared`.

`.env.example`:

```
DATABASE_URL="postgresql://survei:survei@localhost:5432/survei_v2"
DATABASE_URL_TEST="postgresql://survei:survei@localhost:5432/survei_v2_test"
SESSION_SECRET="ganti-dengan-string-acak-minimal-32-karakter"
HASH_SALT="ganti-dengan-string-acak"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="ganti-saat-seed-minimal-10-karakter"
APP_URL="http://localhost:5173"
PORT=3000
UPLOAD_DIR="backend/uploads"
TRUST_PROXY=false
```

Skrip root wajib: `dev`, `build`, `start`, `lint`, `test`, `test:e2e`, `format`, `db:up`, `db:migrate`, `db:reset`, `db:seed`, `db:seed:demo`.

---

## 15. Data Dummy (Seed)

> Dipakai sementara untuk percobaan. Seed **idempoten** (upsert) sehingga aman dijalankan ulang. Foto = placeholder.

### 15.1 Setting awal

`saldoAwal 500000`, `catalogSize 20`, `dominantRatio 70`, `maxQtyPerProduct 5`, `surveyOpen true`, `randomizeQuestionOrder false`, `randomizeCatalogOrder true`.

### 15.2 Soal dummy (skala 1–6; label default)

| Kode | Teks                                                                            | Catatan                                 |
| ---- | ------------------------------------------------------------------------------- | --------------------------------------- |
| Q01  | Saya membandingkan harga di beberapa toko sebelum membeli di marketplace.       |                                         |
| Q02  | Potongan harga (diskon) sangat memengaruhi keputusan saya untuk membeli.        |                                         |
| Q03  | Saya lebih percaya pada produk yang memiliki rating bintang tinggi.             |                                         |
| Q04  | Jumlah produk terjual yang banyak membuat saya lebih yakin untuk membeli.       |                                         |
| Q05  | Saya bersedia membayar lebih mahal demi kualitas yang lebih baik.               |                                         |
| Q06  | Saya membaca ulasan pembeli lain sebelum menyelesaikan pembelian.               |                                         |
| Q07  | Saya sering membeli barang yang tidak direncanakan karena ada promo.            |                                         |
| Q08  | Saya merasa puas dengan pengalaman berbelanja di marketplace.                   |                                         |
| Q09  | Untuk memastikan Anda membaca dengan teliti, pilih angka 4 pada pertanyaan ini. | `isAttentionCheck`, `expectedValue = 4` |
| Q10  | Saya jarang memperhatikan harga saat berbelanja online.                         | `isReverseCoded`                        |

### 15.3 Produk dummy (30 produk = 10 grup × 3 varian)

Komposisi: `PRIA` 12, `WANITA` 12, `UNISEX` 6. Harga dalam Rupiah. Kolom _Diskon_ kosong = tidak ada diskon. Rating 1 desimal.

| Kode | Grup            | Nama                            | Kategori        | Gender | Normal | Diskon | Rating | Terjual | Kriteria                   |
| ---- | --------------- | ------------------------------- | --------------- | ------ | -----: | -----: | -----: | ------: | -------------------------- |
| P1A  | G-KEMEJA        | Kemeja Flanel Kotak Alfa        | Fashion         | PRIA   | 199000 |  99500 |    4.4 |     850 | DISKON_BESAR               |
| P1B  | G-KEMEJA        | Kemeja Flanel Kotak Beta        | Fashion         | PRIA   |  89000 |        |    4.2 |     600 | HARGA_MURAH                |
| P1C  | G-KEMEJA        | Kemeja Flanel Kotak Gamma       | Fashion         | PRIA   | 175000 |        |    4.9 |     300 | RATING_TINGGI_HARGA_NORMAL |
| P2A  | G-PARFUM-PRIA   | Parfum Pria Woody 50ml Alfa     | Parfum          | PRIA   | 150000 |        |    4.6 |   15000 | TERLARIS                   |
| P2B  | G-PARFUM-PRIA   | Parfum Pria Woody 50ml Beta     | Parfum          | PRIA   | 120000 |        |    4.3 |     500 | HARGA_NORMAL               |
| P2C  | G-PARFUM-PRIA   | Parfum Pria Woody 50ml Gamma    | Parfum          | PRIA   | 450000 |        |    4.9 |    1200 | PREMIUM_MAHAL              |
| P3A  | G-SNEAKERS      | Sneakers Pria Alfa              | Fashion         | PRIA   | 350000 | 210000 |    4.5 |    1800 | DISKON_BESAR               |
| P3B  | G-SNEAKERS      | Sneakers Pria Beta              | Fashion         | PRIA   | 180000 |        |    4.1 |     700 | HARGA_MURAH                |
| P3C  | G-SNEAKERS      | Sneakers Pria Gamma             | Fashion         | PRIA   | 320000 |        |    4.8 |    9800 | TERLARIS                   |
| P4A  | G-JAM-PRIA      | Jam Tangan Digital Pria Alfa    | Elektronik      | PRIA   | 120000 |        |    4.4 |     400 | HARGA_NORMAL               |
| P4B  | G-JAM-PRIA      | Jam Tangan Digital Pria Beta    | Elektronik      | PRIA   |  75000 |        |    4.0 |    3200 | HARGA_MURAH                |
| P4C  | G-JAM-PRIA      | Jam Tangan Digital Pria Gamma   | Elektronik      | PRIA   | 280000 |        |    4.9 |     650 | RATING_TINGGI_HARGA_NORMAL |
| W1A  | G-BLOUSE        | Blouse Katun Wanita Alfa        | Fashion         | WANITA | 160000 |  96000 |    4.5 |    1500 | DISKON_BESAR               |
| W1B  | G-BLOUSE        | Blouse Katun Wanita Beta        | Fashion         | WANITA |  79000 |        |    4.2 |    2500 | HARGA_MURAH                |
| W1C  | G-BLOUSE        | Blouse Katun Wanita Gamma       | Fashion         | WANITA | 150000 |        |    4.9 |    8700 | TERLARIS                   |
| W2A  | G-PARFUM-WANITA | Parfum Wanita Floral 50ml Alfa  | Parfum          | WANITA | 130000 |        |    4.8 |     450 | RATING_TINGGI_HARGA_NORMAL |
| W2B  | G-PARFUM-WANITA | Parfum Wanita Floral 50ml Beta  | Parfum          | WANITA | 320000 | 192000 |    4.6 |    2100 | DISKON_BESAR               |
| W2C  | G-PARFUM-WANITA | Parfum Wanita Floral 50ml Gamma | Parfum          | WANITA | 500000 |        |    4.9 |     900 | PREMIUM_MAHAL              |
| W3A  | G-TAS           | Tas Selempang Wanita Alfa       | Fashion         | WANITA | 230000 |        |    4.5 |     600 | HARGA_NORMAL               |
| W3B  | G-TAS           | Tas Selempang Wanita Beta       | Fashion         | WANITA |  99000 |        |    4.0 |    5400 | HARGA_MURAH                |
| W3C  | G-TAS           | Tas Selempang Wanita Gamma      | Fashion         | WANITA | 260000 | 130000 |    4.3 |    1100 | DISKON_BESAR               |
| W4A  | G-SERUM         | Serum Wajah Vitamin C Alfa      | Perawatan Tubuh | WANITA | 110000 |        |    4.7 |   25000 | TERLARIS                   |
| W4B  | G-SERUM         | Serum Wajah Vitamin C Beta      | Perawatan Tubuh | WANITA |  95000 |        |    4.4 |     800 | HARGA_NORMAL               |
| W4C  | G-SERUM         | Serum Wajah Vitamin C Gamma     | Perawatan Tubuh | WANITA | 180000 | 126000 |    4.8 |    3400 | DISKON_BESAR               |
| U1A  | G-EARPHONE      | Earphone Bluetooth TWS Alfa     | Elektronik      | UNISEX | 150000 |        |    4.2 |   12000 | TERLARIS                   |
| U1B  | G-EARPHONE      | Earphone Bluetooth TWS Beta     | Elektronik      | UNISEX | 350000 | 175000 |    4.4 |     900 | DISKON_BESAR               |
| U1C  | G-EARPHONE      | Earphone Bluetooth TWS Gamma    | Elektronik      | UNISEX | 600000 |        |    4.9 |    1600 | PREMIUM_MAHAL              |
| U2A  | G-KOPI          | Kopi Susu Botolan 1L Alfa       | F&B             | UNISEX |  85000 |        |    4.6 |   30000 | TERLARIS                   |
| U2B  | G-KOPI          | Kopi Susu Botolan 1L Beta       | F&B             | UNISEX |  65000 |        |    4.1 |     450 | HARGA_MURAH                |
| U2C  | G-KOPI          | Kopi Susu Botolan 1L Gamma      | F&B             | UNISEX |  90000 |        |    4.9 |     700 | RATING_TINGGI_HARGA_NORMAL |

Beberapa produk memiliki `deskripsi` terisi dan sebagian dikosongkan sengaja untuk menguji tampilan modal tanpa deskripsi (mis. kode berakhiran `B` dikosongkan).

---

## 16. Rencana Implementasi (Milestone untuk Agen)

> Kerjakan **berurutan**. Satu milestone = satu atau lebih commit dengan pesan jelas (`feat:`, `fix:`, `test:`, `chore:`). Jangan lanjut ke milestone berikutnya sebelum **Definition of Done (DoD)** terpenuhi dan `pnpm lint && pnpm typecheck && pnpm test` hijau.

### M0 — Fondasi proyek

- Inisialisasi Next.js + TS strict + Tailwind + shadcn/ui + ESLint/Prettier.
- `docker-compose.yml` (PostgreSQL), `.env.example`, Prisma init, skrip `package.json`.
- Layout dasar, font, token tema, util `money.ts` (format `Rp 1.250.000`), `age.ts`, `prng.ts`.
- **DoD:** `pnpm dev` jalan; `pnpm db:up && pnpm db:migrate` sukses; halaman `/` tampil; `GET /api/health` mengembalikan `ok`.

### M1 — Skema DB & Seed

- Implementasi skema §8.1, migrasi, `seed.ts` (admin dari env, setting, soal & produk dummy §15), idempoten.
- **DoD:** `pnpm db:seed` dua kali berturut-turut tidak menghasilkan duplikat; jumlah soal 10 dan produk 30; password admin ter-hash.

### M2 — Autentikasi & kerangka Admin

- Login/logout, middleware, lockout, rate limit, ganti password, paksa ganti saat pertama login, layout admin, halaman dashboard (statistik dasar), halaman Pengaturan (+ AuditLog).
- **DoD:** Tanpa sesi → 401/redirect; 5 login gagal mengunci akun; perubahan setting tersimpan dan tercatat di audit.

### M3 — Alur Responden: Registrasi & Sesi

- Landing, form data diri (validasi, draft `localStorage`, fokus ke field kosong), `POST /api/respondents`, cookie sesi, kode lanjut, `GET /api/me`, resume, guard rute, halaman `/ditutup`.
- **DoD:** Field kosong tidak mengirim & menandai field; usia benar (uji unit termasuk ulang tahun di hari ini/besok); resume dengan kode memulihkan sesi; survei ditutup → registrasi ditolak.

### M4 — Survei Likert

- Admin CRUD soal (versi, soft delete, reorder, label, flag).
- Halaman `/survei`: kartu, pill, progress sticky, autosave, auto-advance, validasi strict + scroll/sorot soal kosong, attention check, reverse flag, keyboard 1–6, urutan acak opsional.
- **DoD:** Refresh di tengah survei mempertahankan jawaban; submit dengan soal kosong → ditolak + scroll ke soal pertama kosong; edit soal ber-jawaban membuat versi baru; E2E mobile viewport lulus.

### M5 — Produk & Impor

- Admin CRUD produk + upload foto (validasi magic bytes), tabel filter, template impor, pratinjau + commit impor (exceljs), soft delete.
- **DoD:** Impor file 30 baris dengan 3 baris salah menampilkan 3 error berikut nomor baris dan tidak menyimpan apa pun sebelum konfirmasi; upsert berdasarkan `kode_produk` bekerja; file bukan gambar ditolak.
- _Catatan agen:_ untuk `foto_url`, **v1.1 cukup menyimpan URL https sebagai referensi tampilan tanpa mengunduh**, dengan CSP `img-src` mengizinkan https; catat di `docs/DECISIONS.md`.

### M6 — Simulasi Belanja

- Algoritma katalog §10 (+ unit test), `GET /api/shop/catalog`, UI katalog, quick view, header dompet, keranjang server-side, validasi saldo server, toast saldo kurang, konfirmasi & checkout idempoten, struk, halaman selesai.
- **DoD:** Test unit algoritma lulus (§10 poin 6); request API langsung dengan qty/produk berlebih → 422; dua request keranjang paralel tidak bisa melampaui saldo (uji konkurensi); refresh mempertahankan katalog & keranjang; checkout dua kali = satu order.

### M7 — Behavior Log

- Hook klien untuk event, batching + `sendBeacon`, `POST /api/events`, pencatatan `STAGE_*` di server, durasi view produk, event saldo kurang.
- **DoD:** Skenario manual menghasilkan urutan event yang benar; event tidak valid ditolak; tidak memblokir UI saat jaringan lambat.

### M8 — Responden Admin & Ekspor

- Tabel responden + detail + filter, dashboard lengkap, ekspor 8 sheet, CSV per sheet (P1), proteksi formula injection, zona bahaya hapus data uji coba.
- **DoD:** File ekspor terbuka di Excel/LibreOffice; kolom sesuai §11; sel berawalan `=` tidak dieksekusi; purge memerlukan konfirmasi `HAPUS` + password dan tercatat di audit.

### M9 — Hardening & QA

- Header keamanan, rate limit menyeluruh, aksesibilitas (axe), Lighthouse, README (setup, env, backup, deploy), dokumentasi `docs/DECISIONS.md`, E2E lengkap, perbaikan bug.
- **DoD:** Seluruh Checklist Penerimaan §17 tercentang.

---

## 17. Pengujian & Checklist Penerimaan

### 17.1 Strategi

| Tingkat                          | Cakupan wajib                                                                                                                                                                                        |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit (Vitest)                    | `age.ts`, `money.ts`, PRNG & algoritma katalog, penghitung dominan (BR-10), validator Zod, parser/validator impor, formula-injection escaper                                                         |
| Integrasi API (Vitest + DB test) | Guard status, registrasi, autosave, submit tidak lengkap, saldo & kuantitas, checkout idempoten, konkurensi keranjang, 401 admin, rate limit                                                         |
| E2E (Playwright)                 | Jalur bahagia laki-laki & perempuan (viewport mobile & desktop), refresh di tiap tahap, resume dengan kode, soal terlewat, saldo kurang, ekspor admin (unduh & verifikasi sheet), impor dengan error |

### 17.2 Checklist Penerimaan

- [ ] Registrasi menolak field kosong/invalid dan menandai field; draft bertahan saat refresh.
- [ ] Usia terhitung benar dan tersimpan.
- [ ] Jawaban Likert tersimpan otomatis per soal; refresh tidak menghilangkannya.
- [ ] Submit dengan soal kosong membatalkan navigasi, menampilkan notifikasi, dan menggulir ke soal kosong pertama.
- [ ] Katalog laki-laki ≈ 70% produk `PRIA`+`UNISEX` dan 30% `WANITA` (sesuai `catalogSize` & `dominantRatio`); katalog perempuan kebalikannya.
- [ ] Produk dengan grup sama dan kriteria berbeda tampil bersama dalam katalog.
- [ ] Katalog & urutan identik setelah refresh.
- [ ] Saldo berkurang/bertambah real-time; melebihi saldo → toast dan produk tidak masuk keranjang; server menolak manipulasi.
- [ ] Checkout menghasilkan struk benar; tidak bisa checkout dua kali.
- [ ] Status `COMPLETED` tidak dapat mengubah keranjang/jawaban.
- [ ] Admin: CRUD soal (versi), CRUD produk, impor dengan pratinjau, pengaturan, buka/tutup survei.
- [ ] Ekspor 8 sheet sesuai spesifikasi; ID konsisten antarsheet.
- [ ] Purge data uji coba bekerja dengan konfirmasi ganda.
- [ ] Tidak ada password/secret hardcode di repo; `.env.example` lengkap.
- [ ] Lighthouse mobile Performance ≥ 85, Accessibility ≥ 90.

---

## 18. Panduan Kerja untuk AI Agent (OpenCode / Codex)

1. **Baca seluruh PRD ini sebelum menulis kode.** Ikuti urutan milestone §16.
2. **Jangan menambah fitur** di luar PRD. Jika menemukan ambiguitas, pilih opsi paling sederhana yang konsisten dengan PRD dan catat di `docs/DECISIONS.md` (format: tanggal, konteks, keputusan, alasan).
3. **Server adalah sumber kebenaran** untuk saldo, harga, status, dan katalog. Klien hanya menampilkan.
4. **Semua perhitungan uang integer.** Tidak ada `float`/`number` desimal untuk Rupiah.
5. **Validasi dengan Zod** di setiap batas sistem (request, impor, env).
6. **Setiap aturan di §7 dan properti di §10 harus punya tes otomatis.**
7. Tulis kode **TypeScript strict**, tanpa `any` kecuali dibenarkan komentar.
8. Teks antarmuka berbahasa **Indonesia**; nama variabel/kode berbahasa Inggris atau konsisten dengan skema (`nama`, `usia` dipertahankan sesuai skema).
9. Sebelum menandai milestone selesai, jalankan: `pnpm lint && pnpm typecheck && pnpm test` (dan `pnpm test:e2e` mulai M3).
10. Jangan pernah meng-commit `.env`, file di `public/uploads`, atau data responden.
11. Setiap endpoint baru: skema Zod, guard status/autentikasi, kode error konsisten (§9), dan minimal satu tes.
12. Bila ada konflik antara dokumen ini dan kode yang sudah ada, **dokumen ini menang** kecuali tercatat di `DECISIONS.md`.

_Prompt awal yang disarankan untuk agen:_

> Baca `PRD.md` sepenuhnya. Mulai dari milestone M0, kerjakan berurutan sampai M9. Setelah tiap milestone, jalankan lint, typecheck, dan test, ringkas apa yang selesai, lalu lanjut. Catat asumsi di `docs/DECISIONS.md`. Jangan menambah fitur di luar PRD.

---

## 19. Risiko & Mitigasi

| Risiko                                                      | Dampak                  | Mitigasi                                                  |
| ----------------------------------------------------------- | ----------------------- | --------------------------------------------------------- |
| Responden menutup tab di tengah jalan                       | Data hilang             | Autosave server, kode lanjut, keranjang di server         |
| Manipulasi saldo/harga dari client                          | Data tidak valid        | Validasi & hitung harga di server, transaksi + penguncian |
| Admin mengubah soal/produk di tengah pengumpulan data       | Data tidak konsisten    | Versi soal, snapshot, soft delete, tombol tutup survei    |
| Bias posisi produk di katalog                               | Hasil analisis bias     | Randomisasi seed, simpan posisi, tidak ada sorting        |
| Responden asal-asalan mengisi                               | Data berkualitas rendah | Attention check, durasi per tahap, flag duplikat          |
| File impor/ekspor berbahaya (formula injection, file palsu) | Keamanan pengguna Excel | Escape sel, validasi tipe/ukuran, parsing aman            |
| Pengisian ganda oleh orang yang sama                        | Data ganda              | Flag `dupFlag` (tidak memblokir), tinjauan admin          |
| Beban saat pengumpulan massal                               | Lambat/gagal            | Indeks DB, batching event, pagination, rate limit         |

---

## 20. Backlog (Ditunda)

1. Halaman persetujuan responden (_informed consent_) dan ekspor teranonimisasi (hanya `ID_Responden`).
2. Pencarian/kurasi soal & produk asli menggantikan data dummy; **Fase 0** finalisasi instrumen + pilot 5–10 orang.
3. Mode satu-soal-per-layar (gaya Typeform) sebagai opsi tampilan survei.
4. Mode gelap, multi-bahasa.
5. Beberapa admin dengan peran berbeda, beberapa survei/periode paralel, A/B test katalog.
6. Penyimpanan gambar S3/Cloud, unduh gambar otomatis dari `foto_url`.
7. Dashboard analitik (grafik pembelian per kriteria/gender) di dalam aplikasi.
8. Unggah foto produk massal via **ZIP** (ditunda; butuh pengamanan zip-bomb/path traversal, batas ukuran terkompresi/terekstrak, dan validasi isi sebelum ekstrak).

---

## Lampiran A — Diagram Alur Tingkat Tinggi

```mermaid
flowchart TD
    A([Mulai]) --> B[Isi data diri: nama, tgl lahir, gender]
    B --> C{Data lengkap & valid?}
    C -- Belum --> B
    C -- Ya --> D[Buat sesi + kode lanjut]
    D --> E[Survei Likert 1-6 + autosave]
    E --> F{Semua soal terisi?}
    F -- Belum --> E
    F -- Ya --> G{Gender?}
    G -- Laki-laki --> H[Katalog 70% dominan pria/unisex + 30% wanita]
    G -- Perempuan --> I[Katalog 70% dominan wanita/unisex + 30% pria]
    H --> J[Simulasi belanja: keranjang + saldo dummy]
    I --> J
    J --> K{Saldo cukup?}
    K -- Tidak --> L[Notifikasi saldo kurang] --> J
    K -- Ya --> M[Klik Beli + konfirmasi]
    M --> N[Struk + terima kasih]
    N --> O([Selesai])
```

## Lampiran B — Contoh Kode Error Standar

| Kode                     | HTTP | Arti                                                                        |
| ------------------------ | ---: | --------------------------------------------------------------------------- |
| `VALIDATION_ERROR`       |  400 | Input tidak valid (`details` berisi field)                                  |
| `UNAUTHORIZED`           |  401 | Tidak ada/ kedaluwarsa sesi                                                 |
| `FORBIDDEN_STAGE`        |  403 | Aksi tidak sesuai status responden                                          |
| `SURVEY_CLOSED`          |  403 | Survei ditutup admin                                                        |
| `NOT_FOUND`              |  404 | Sumber daya tidak ada                                                       |
| `INVALID_CODE`           |  404 | Kode lanjut tidak valid                                                     |
| `INCOMPLETE_SURVEY`      |  422 | Ada soal belum terjawab                                                     |
| `INSUFFICIENT_BALANCE`   |  422 | Saldo dummy tidak cukup                                                     |
| `QTY_EXCEEDS_LIMIT`      |  422 | Melebihi batas qty per produk                                               |
| `PRODUCT_NOT_IN_CATALOG` |  422 | Produk bukan bagian katalog responden                                       |
| `EMPTY_CART`             |  422 | Checkout tanpa item                                                         |
| `RATE_LIMITED`           |  429 | Terlalu banyak permintaan                                                   |
| `INVALID_BODY`           |  400 | Body JSON rusak                                                             |
| `PARSE_ERROR`            |  400 | File impor tidak bisa dibaca, format/ukuran/jumlah baris di luar batas      |
| `INVALID_HEADERS`        |  400 | Kolom wajib file impor tidak ada                                            |
| `INVALID_TOKEN`          |  400 | Token pratinjau impor tidak valid/kedaluwarsa                               |
| `NO_VALID_ROWS`          |  400 | Tidak ada baris valid untuk disimpan                                        |
| `HAS_ERRORS`             |  400 | Mode "simpan semua" padahal masih ada baris error                           |
| `TOO_MANY_FILES`         |  400 | Foto massal lebih dari 100 file                                             |
| `INVALID_FILE`           |  400 | Nama file pratinjau foto tidak aman                                         |
| `NO_MATCHED_FILES`       |  400 | Tidak ada foto yang cocok dengan kode produk                                |
| `CSRF_BLOCKED`           |  403 | Header `Origin` tidak cocok                                                 |
| `CONFLICT`               |  409 | Kode soal/produk sudah dipakai                                              |
| `ACCOUNT_LOCKED`         |  423 | Akun admin terkunci sementara                                               |
| `INTERNAL_ERROR`         |  500 | Kesalahan server (tanpa detail sensitif)                                    |
| `PREVIEW_FAILED`         |  500 | Pratinjau foto massal gagal diproses                                        |
| `FILE_COPY_FAILED`       |  500 | Gagal menyalin foto massal ke folder upload                                 |
| `TRANSACTION_FAILED`     |  500 | Commit impor gagal dan seluruh transaksi dibatalkan (tanpa detail sensitif) |

_— Akhir dokumen —_
