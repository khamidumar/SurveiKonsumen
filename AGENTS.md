# AGENTS.md — Panduan Kerja AI Agent

Dokumen ini dibaca otomatis oleh AI coding agent (OpenCode, Codex, dan sejenisnya) di setiap sesi.
Sumber kebenaran produk adalah **`PRD.md` (v1.32)**. Dokumen ini hanya mengatur **cara bekerja**.

> **Prioritas aturan:** instruksi eksplisit dari pemilik repo di sesi berjalan > `AGENTS.md` > `PRD.md` > kebiasaan umum.
> Jika `AGENTS.md` dan `PRD.md` bertentangan soal perilaku produk, **`PRD.md` menang**. Soal cara kerja, **`AGENTS.md` menang**.

---

## 1. Konteks Proyek (Ringkas)

Web app survei konsumen untuk penelitian perilaku belanja marketplace.

**Alur responden (tanpa login):** data diri (nama, tanggal lahir, pendapatan, PayLater) → survei Likert 1–6 → simulasi belanja dengan saldo dummy → struk.
**Alur admin (`/admin`):** pengaturan, CRUD soal, CRUD produk + impor Excel, daftar responden, ekspor Excel 8 sheet.
**Inti penelitian:** semua responden melihat katalog yang sama (semua produk aktif) dengan urutan acak ber-seed per responden; setiap produk punya `kriteria` serta `grup` untuk dianalisis. Data diri: nama, tanggal lahir, jenis kelamin, rentang pendapatan, pengalaman PayLater (gender dihapus di PRD v1.7, jenis kelamin responden kembali di PRD v1.18).

**Stack final (jangan diganti tanpa alasan tertulis):**
JavaScript (ES Modules, Node 22+, tanpa TypeScript) · pnpm workspace (`backend/`, `frontend/`, `shared/`) · Express 5 · PostgreSQL 16+ lewat `pg` tanpa ORM · Vue 3 + Vite · Vue Router 4 · Pinia · TanStack Vue Query · Tailwind 3.4 · shadcn-vue (Reka UI, mode JS) · vue-sonner · @lucide/vue · Zod · exceljs · Vitest + Supertest · Playwright.

Rencana pembangunan ulang dan aturan teknis rinci: `docs/PLAN-REBUILD-EXPRESS-VUE-POSTGRES.md`.

---

## 2. Perintah Wajib

Gunakan **pnpm**. Jangan pakai npm/yarn.

| Tujuan                                                  | Perintah            |
| ------------------------------------------------------- | ------------------- |
| Install dependensi                                      | `pnpm install`      |
| Nyalakan PostgreSQL lokal (opsional, Docker)            | `pnpm db:up`        |
| Migrasi database                                        | `pnpm db:migrate`   |
| Isi data awal (idempoten)                               | `pnpm db:seed`      |
| Reset database dev (hanya `survei_v2`/`survei_v2_test`) | `pnpm db:reset`     |
| Data demo dev (13 responden `[DEMO]`)                   | `pnpm db:seed:demo` |
| Jalankan dev server                                     | `pnpm dev`          |
| Dev server terbuka ke Wi-Fi (coba dari HP)              | `pnpm dev:lan`      |
| Lint                                                    | `pnpm lint`         |
| Unit & integrasi                                        | `pnpm test`         |
| E2E                                                     | `pnpm test:e2e`     |
| Format                                                  | `pnpm format`       |
| Build produksi                                          | `pnpm build`        |
| Uji beban (500 responden, DB uji)                       | `pnpm loadtest`     |

**Gerbang kualitas sebelum menyatakan pekerjaan selesai (wajib hijau semua):**

```bash
pnpm lint && pnpm test
# mulai milestone R4 ke atas, tambahkan:
pnpm test:e2e
```

Jangan menyatakan "selesai" jika salah satu gagal. Laporkan kegagalan apa adanya beserta penyebabnya.

---

## 3. Cara Mengerjakan Tugas

1. **Baca dulu, tulis kemudian.** Baca bagian PRD yang relevan dan kode yang sudah ada sebelum mengubah apa pun.
2. **Ikuti urutan milestone** R0 → R11 (`docs/PLAN-REBUILD-EXPRESS-VUE-POSTGRES.md` §7). Jangan melompat. Satu milestone harus memenuhi Definition of Done-nya sebelum lanjut.
3. **Rencanakan singkat sebelum implementasi** untuk tugas yang menyentuh lebih dari 3 file: tulis daftar file yang akan diubah dan alasannya, lalu kerjakan.
4. **Perubahan kecil dan terfokus.** Satu commit = satu maksud. Hindari refactor yang tidak diminta.
5. **Tes berjalan bersama kode.** Setiap aturan bisnis (PRD §7) dan properti algoritma (PRD §10) harus punya tes otomatis. Perbaikan bug dimulai dari tes yang gagal.
6. **Verifikasi hasilnya sendiri.** Jalankan perintah, baca outputnya, jangan berasumsi sesuatu "pasti jalan".
7. **Laporan akhir tiap milestone** (singkat): apa yang selesai, tes yang ditambahkan, hasil gerbang kualitas, asumsi yang diambil, dan hal yang belum selesai.

### Jika menemukan ambiguitas

- Pilih opsi **paling sederhana** yang konsisten dengan PRD, lanjutkan, dan catat di `docs/DECISIONS.md`:

  ```
  ## YYYY-MM-DD — Judul keputusan
  - Konteks:
  - Keputusan:
  - Alasan:
  - Dampak/Alternatif yang ditolak:
  ```

- **Berhenti dan bertanya** hanya bila keputusan itu: mengubah skema data secara signifikan, mengubah perilaku yang tercantum di PRD, menyentuh keamanan, atau tidak bisa dibatalkan.

---

## 4. Aturan Domain yang TIDAK Boleh Dilanggar

Aturan ini adalah inti integritas data penelitian. Pelanggaran dianggap bug kritis.

1. **Server adalah sumber kebenaran** untuk saldo, harga, status responden, dan katalog. Klien hanya menampilkan dan tidak pernah menjadi dasar perhitungan.
2. **Uang selalu integer Rupiah.** Dilarang memakai `float` atau `number` desimal untuk uang. Format tampilan lewat util `shared/src/money.js` (`Rp 1.250.000`).
3. **Harga dihitung di server:** `hargaDiskon ?? hargaNormal`. Tidak menerima harga dari request klien.
4. **Total keranjang ≤ `Respondent.saldoAwal`** dalam keadaan apa pun, termasuk request paralel. Gunakan transaksi + penguncian baris (`SELECT ... FOR UPDATE` atau setara).
5. **Checkout idempoten dan atomik** (satu transaksi). Satu respondent = maksimal satu `Order`.
6. **Snapshot, bukan referensi:** saldo awal, data katalog (`ProductDisplay.snapshot`), dan item order (`OrderItem`) membekukan nilai saat itu. Perubahan admin sesudahnya tidak boleh mengubah data historis.
7. **Katalog deterministik:** seed sama + data sama = katalog dan urutan sama. Katalog disimpan pada kunjungan pertama dan tidak dibuat ulang.
8. **Data penelitian tidak dihapus permanen** kecuali lewat fitur "Hapus data uji coba" (konfirmasi `HAPUS` + password admin + audit log). Soal dan produk memakai **soft delete**. Soal yang sudah berjawaban dan diubah teksnya membuat **versi baru**.
9. **Nilai jawaban = integer 1–6:** Likert = skala, pilihan ganda = nomor opsi (A = 1 … F = 6). Isian opsi "lain" disimpan terpisah (`other_text`). Data mentah tidak pernah dibalik di ekspor (reverse-coded hanya penanda).
10. **Status responden menentukan akses.** Setiap endpoint dan halaman responden memvalidasi status (`SURVEYING` / `SHOPPING` / `COMPLETED`) di server.
11. **Ekspor wajib aman formula injection:** sel teks berawalan `=`, `+`, `-`, `@`, tab, atau CR diberi awalan `'`.

---

## 5. Standar Kode

### JavaScript & struktur

- JavaScript ES Modules tanpa TypeScript. Pengganti pemeriksa tipe:
  - Setiap input dari luar (request, query, params, file impor, env, `localStorage`) divalidasi **Zod `.strict()`** sebelum dipakai.
  - Setiap baris DB dibentuk ulang oleh repository (`camelRow`/`mapX`) sehingga service menerima objek berbentuk pasti.
  - ESLint ketat (`no-undef`, `no-unused-vars`, `eqeqeq`, `no-implicit-coercion`, `eslint-plugin-vue`).
- Skema Zod **berbagi sumber** di `shared/src/validators/`, dipakai backend dan frontend.
- `backend` dan `frontend` tidak saling mengimpor; kode bersama hanya lewat `@survei/shared`. `shared` tidak memakai Node API, `pg`, Express, atau Vue.
- Lapisan backend: `route → middleware → controller → service → repository → PostgreSQL`. Controller tipis; aturan bisnis di `services/`; fungsi murni di `lib/`.
- **SQL hanya boleh ada di `backend/src/repositories/`** (plus file migrasi). Service tidak menulis SQL.
- Hindari file > 300 baris dan fungsi > 60 baris; pecah bila perlu.

### Penamaan

- Kode dan identifier: bahasa Inggris, kecuali nama yang mengikuti skema domain (`nama`, `usia`, `saldoAwal`, `hargaNormal`, dst.) tetap dipertahankan.
- Komponen Vue `PascalCase.vue`, fungsi/variabel `camelCase`, konstanta `SCREAMING_SNAKE_CASE`, modul JS `kebab-case.js`. Tabel/kolom DB `snake_case`.
- Teks antarmuka: **Bahasa Indonesia**, nada santai-sopan, ringkas.

### API

- Setiap endpoint: skema Zod (`.strict()`), guard autentikasi/status, error berformat standar:
  ```json
  {
    "error": {
      "code": "INSUFFICIENT_BALANCE",
      "message": "Maaf, sisa uang dummy Anda tidak mencukupi.",
      "details": {}
    }
  }
  ```
- Gunakan kode error dari PRD Lampiran B. Menambah kode baru = tambahkan ke PRD dan tes.
- Operasi multi-langkah dibungkus `withTransaction(async (client) => …)` (`backend/src/db/transaction.js`; ROLLBACK otomatis, retry deadlock 3×).
- Mutasi harus **idempoten** bila memungkinkan (autosave jawaban, checkout, generate katalog).

### Database

- Perubahan skema **hanya** lewat file `backend/db/migrations/NNN_nama.sql` baru. Jangan edit migrasi yang sudah ada.
- SQL selalu berparameter (`$1, $2, …`). Dilarang menyambung string berisi input. Kolom `ORDER BY` dan arah sortir dari **daftar putih**.
- Tulis JSONB dengan `JSON.stringify(value)` + `$n::jsonb` (array JS tanpa stringify menjadi array PostgreSQL).
- `COUNT(*)` di-cast `::int`; BIGINT dibiarkan string; DATE dibaca sebagai `'YYYY-MM-DD'`.
- Tambahkan indeks untuk kolom yang difilter/di-join sering (lihat PRD §8.1).
- Seed harus **idempoten** (`INSERT … ON CONFLICT DO NOTHING`).

### UI/UX

- **Mobile-first** (target 360–430 px). Area sentuh ≥ 44 px (pill Likert ≥ 48 px).
- Aksesibilitas WCAG 2.1 AA: label form, fokus terlihat, `aria-live` untuk toast & saldo, pill Likert sebagai `radiogroup`, kontras memadai.
- Animasi 150–300 ms dan wajib menghormati `prefers-reduced-motion`.
- Gunakan komponen shadcn-vue (`frontend/src/components/ui/`) dan token tema; jangan menulis warna/ukuran acak di banyak tempat. Ubah hanya kelas/varian komponen, bukan struktur Reka UI (atribut aksesibilitas).
- Tangani tiga keadaan di setiap layar data: **loading, kosong, error**.
- **Setiap tugas UI wajib diverifikasi pada 360 px dan 1280 px (tes e2e viewport); tugas tidak boleh dicentang sebelum lulus.**
- **Setiap tugas UI/UX wajib memuat skill `antislop` (`.claude/skills/`) beserta `antislop-ui`, `antislop-layoutmobile`, dan `antislop-human` sebelum menulis atau mengubah komponen; `antislop-copywriting` untuk teks antarmuka.** Arah desain sudah ditetapkan: token tema yang ada (admin "kertas & tinta" terang/gelap di `admin-theme.css`, responden "Stempel" navy & emas di `respondent-theme.css`). Skill ini filter, bukan pengganti aturan di dokumen ini; bila bertentangan, `AGENTS.md` menang.

---

## 6. Keamanan (Wajib)

- **Jangan pernah** meng-hardcode atau meng-commit secret, password, token, atau data responden. Semua konfigurasi lewat env; perbarui `backend/.env.example` (atau `frontend/.env.example`) bila ada variabel baru.
- Password admin awal berasal dari `ADMIN_EMAIL` / `ADMIN_PASSWORD` saat seed. Tidak ada password default di repo. `mustChangePassword = true`.
- Hash password: `bcryptjs` cost 12. Token sesi responden: 32 byte CSPRNG, **simpan hash SHA-256** di DB, cookie `HttpOnly` + `SameSite=Lax` (+ `Secure` di produksi).
- Seluruh `/api/admin/**` dilindungi middleware `requireAdmin` (401) dan halaman `/admin/**` oleh guard router (redirect ke login). Ada tes yang memastikan 401 tanpa sesi untuk setiap route admin.
- Verifikasi header `Origin` pada semua request mutasi (CSRF).
- Rate limit: registrasi, login admin, ekspor, impor.
- Upload gambar: verifikasi **magic bytes**, batas 2 MB, nama file diacak, hanya jpg/png/webp.
- Impor Excel: batas 5 MB / 2.000 baris, baca sebagai data (bukan eksekusi), gunakan **exceljs** (bukan `xlsx`/SheetJS untuk file tak tepercaya).
- **Jangan mencatat PII** (nama, tanggal lahir) di log. Gunakan `ID_Responden`/`id`.
- Jangan menonaktifkan pemeriksaan keamanan, lint, atau tes agar build lolos.

---

## 7. Strategi Pengujian

| Tingkat                                       | Wajib mencakup                                                                                                                                                                                                                              |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Unit** (Vitest)                             | `age.js` (termasuk hari ulang tahun), `money.js`, PRNG & algoritma katalog, penentuan kategori/kriteria dominan (BR-10), validator Zod, validator baris impor, escaper formula injection                                                    |
| **Integrasi API** (Supertest → `createApp()`) | Guard status, registrasi, autosave, submit tidak lengkap (`INCOMPLETE_SURVEY`), saldo/qty/produk di luar katalog, checkout idempoten, **konkurensi keranjang**, 401 admin, rate limit                                                       |
| **E2E** (Playwright)                          | Jalur penuh laki-laki dan perempuan (viewport mobile + desktop), refresh di tiap tahap, buka lagi link di browser yang sama (sesi 12 jam), soal terlewat → scroll ke soal kosong, saldo kurang, ekspor admin (unduh + verifikasi 8 sheet), impor dengan baris error |

Aturan tes:

- Tes harus deterministik. Jangan bergantung pada waktu nyata atau acak tanpa seed; gunakan seed tetap dan jam yang bisa diatur.
- Jangan menghapus atau melemahkan tes yang gagal demi lolos. Perbaiki penyebabnya.
- Tes DB memakai database terpisah dan membersihkan data setelah dijalankan.

---

## 8. Git & Commit

- Gunakan **Conventional Commits**: `feat:`, `fix:`, `test:`, `refactor:`, `docs:`, `chore:`.
  Contoh: `feat(shop): validasi saldo di server pada update keranjang`.
- Satu perubahan logis per commit. Jangan menggabungkan refactor dengan fitur.
- Jangan commit: `.env`, `backend/uploads/*`, `node_modules`, `frontend/dist`, dump database, file ekspor.
- Jangan menulis ulang riwayat (`push --force`, `rebase` pada branch bersama) tanpa diminta.
- Bila bekerja di branch: `feat/<milestone>-<topik>`, contoh `feat/r7-simulasi-belanja`.

---

## 9. Batasan Tindakan (Perlu Konfirmasi Pemilik)

Jangan lakukan hal berikut tanpa persetujuan eksplisit:

- Menghapus/men-drop tabel atau data, menjalankan `db:reset` pada database selain dev lokal. Jangan menyentuh database aplikasi lama (`survei`, `survei_test`).
- Mengubah stack, menambah dependensi besar, atau mengganti library inti.
- Mengubah perilaku yang tercantum di PRD (aturan bisnis, alur, format ekspor).
- Menghubungi layanan eksternal atau mengirim data keluar dari mesin lokal.
- Mengubah pengaturan keamanan atau melonggarkan validasi.
- Menambah fitur di luar PRD (lihat PRD §2.2 dan §20 untuk daftar yang sengaja ditunda).

Menambah dependensi kecil yang jelas dibutuhkan diperbolehkan; **catat alasannya** di `docs/DECISIONS.md`.

---

## 10. Definition of Done (Per Milestone)

Sebuah milestone dianggap selesai hanya jika **semua** terpenuhi:

- [ ] Seluruh DoD milestone di `docs/PLAN-REBUILD-EXPRESS-VUE-POSTGRES.md` §7 (dan PRD §16 yang dirujuk) terpenuhi dan terverifikasi.
- [ ] `pnpm lint && pnpm test` hijau (dan `pnpm test:e2e` mulai R4).
- [ ] Tes baru mencakup aturan bisnis/properti yang disentuh.
- [ ] Tidak ada secret/PII di kode, log, atau commit.
- [ ] `.env.example` (backend/frontend), README, dan `docs/DECISIONS.md` diperbarui bila perlu.
- [ ] Laporan singkat milestone ditulis (apa selesai, tes, asumsi, sisa pekerjaan).

---

## 11. Gaya Komunikasi Agen

- Ringkas dan faktual. Hindari basa-basi; sebutkan file dan perintah yang relevan.
- Nyatakan secara jujur apa yang **sudah diverifikasi** (dijalankan) dan apa yang **belum**.
- Bila gagal atau terblokir, jelaskan penyebab, apa yang sudah dicoba, dan opsi berikutnya, bukan sekadar "tidak bisa".
- Jangan mengklaim fitur selesai jika hanya sebagian. Sebutkan bagian yang tersisa.

---

## 12. Referensi Cepat

| Butuh                        | Lihat                                                           |
| ---------------------------- | --------------------------------------------------------------- |
| Alur & requirement responden | `PRD.md` §5                                                     |
| Requirement admin            | `PRD.md` §6                                                     |
| Aturan bisnis                | `PRD.md` §7                                                     |
| Model data (SQL)             | `PRD.md` §8, `backend/db/migrations/`                           |
| Spesifikasi API & kode error | `PRD.md` §9 dan Lampiran B                                      |
| Algoritma katalog seragam    | `PRD.md` §10                                                    |
| Format ekspor 8 sheet        | `PRD.md` §11                                                    |
| Keamanan & NFR               | `PRD.md` §13                                                    |
| Struktur proyek & env        | `PRD.md` §14, `docs/PLAN-REBUILD-EXPRESS-VUE-POSTGRES.md` §2–§5 |
| Data dummy                   | `PRD.md` §15                                                    |
| Milestone & DoD              | `PRD.md` §16                                                    |
| Checklist penerimaan         | `PRD.md` §17                                                    |

---

### Prompt Awal yang Disarankan

> Baca `AGENTS.md`, `PRD.md` (v1.7), dan `docs/PLAN-REBUILD-EXPRESS-VUE-POSTGRES.md` sepenuhnya. Kerjakan milestone berurutan. Di akhir tiap milestone jalankan `pnpm lint && pnpm test` (ditambah `pnpm test:e2e` mulai R4), laporkan hasilnya, catat keputusan di `docs/DECISIONS.md`, lalu lanjut. Jangan menambah fitur di luar PRD.
