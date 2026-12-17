# PRD — Web App Survei Konsumen & Simulasi Belanja Marketplace

| Atribut       | Nilai                                                    |
| ------------- | -------------------------------------------------------- |
| Nama proyek   | **Survei Konsumen — Simulasi Belanja Marketplace**       |
| Versi dokumen | **1.32** (revisi dari v1.31)                             |
| Tanggal       | 17 Desember 2026                                         |
| Status        | Siap implementasi (Ready for Development)                |
| Pembaca utama | AI coding agent (OpenCode / Codex) dan developer manusia |
| Bahasa produk | Indonesia (`id-ID`), zona waktu `Asia/Jakarta`           |

## Changelog v1.31 → v1.32

| #   | Perubahan |
| --- | --- |
| 1   | **Kode lanjut dihapus** (usulan admin, arahan pemilik 17 Des 2026): tidak ada lagi kode, halaman `/lanjutkan`, `POST /api/respondents/resume`, maupun `INVALID_CODE`. Membuka lagi link survei di browser yang sama langsung melanjutkan ke tahap terakhir; yang sudah selesai melihat beranda biasa (§5.5). Kolom `resume_code` dipertahankan tanpa migrasi. |
| 2   | **Sesi responden berakhir setelah 12 jam tidak aktif** (sebelumnya cookie 14 hari sejak daftar). Lewat itu responden mulai dari data diri sebagai responden baru (FR-X-02). |
| 3   | **Animasi karcis** setelah data diri tersimpan: karcis "Data diri lengkap" digunting dan sobek (±1,5 detik), membuka halaman Petunjuk tanpa klik tambahan. Bisa dilewati dengan ketukan atau Escape, tidak tampil saat `prefers-reduced-motion` (§12.1). |

## Changelog v1.30 → v1.31

| #   | Perubahan                                                                                                                                                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Animasi pembuka beranda** (arahan pemilik 17 Des 2026): saat `/` pertama kali dibuka di sebuah tab, paket jatuh lalu terbuka memperlihatkan beranda (±2,25 detik). Bisa dilewati dengan ketukan atau Escape, tidak tampil saat `prefers-reduced-motion` (§12.1). |

## Changelog v1.29 → v1.30

| #   | Perubahan                                                                                                                                                                                                                                                                                                                   |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Tema responden "Stempel"** (arahan pemilik 17 Des 2026, menggantikan tampilan terang & netral): latar navy, kertas putih bergaris tegas, aksen emas, cap stempel saat kolom data diri terisi, di tengah dan di akhir survei, serta di struk (§12.1). Alur, data, API, dan ekspor tidak berubah. Tema admin tidak berubah. |

## Changelog v1.28 → v1.29

| #   | Perubahan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Anggap responden selesai** (arahan pemilik 16 Des 2026): responden yang belum selesai dianggap selesai bila tidak aktif lebih dari `autoCloseDays` hari (awal 2, 0 = mati) atau lewat tombol "Selesaikan semua" di Data Responden. Status, filter, jawaban, dan ekspor tidak berubah; yang dianggap selesai hanya tidak dihitung di peringatan halaman Soal, dan terhitung lagi bila kembali (FR-A-14). Daftar responden menampilkan sampai mana pengerjaan di bawah status (FR-A-40). Migrasi `009`, API `POST respondents/close-unfinished`, audit `ADMIN_CLOSE_RESPONDENTS`. Tanpa kode error baru. |

## Changelog v1.27 → v1.28

| #   | Perubahan                                                                                                                                                                                                        |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Panduan kecenderungan** (arahan pemilik 15 Des 2026): pilihan `Panduan_Kecenderungan` di daftar sheet menu Data & Ekspor; tombolnya menjadi "Unduh Excel" (FR-A-47). Delapan sheet data dan CSV tidak berubah. |

## Changelog v1.26 → v1.27

| #   | Perubahan                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Menu Data & Ekspor** (arahan pemilik 14 Des 2026), `/admin/ekspor` setelah Responden; panel Ekspor data di dashboard dihapus. Filter: status, tanggal daftar, jenis kelamin, usia, pendapatan, PayLater, kecenderungan tertinggi, buang data bermasalah. Daftar responden yang cocok tampil dulu (20 per halaman), lalu ekspor Excel 8 sheet, rangkuman, dan CSV memakai filter yang sama (FR-A-42, FR-A-46). Di HP, menu ini ada di popup Responden. |
| 2   | **Rangkuman dari menu Data & Ekspor** menambah sheet `Daftar_Responden` berisi nama (FR-A-42a). Rangkuman dari panel Kecenderungan belanja tetap tanpa nama.                                                                                                                                                                                                                                                                                            |
| 3   | **Nama file mengikuti filter** dan **tampilan Excel rapi** (header biru, garis, format Rupiah, lebar kolom menurut isi, rangkuman siap cetak A4) (§11). Parameter `scope` diganti filter (`status`, dst.).                                                                                                                                                                                                                                              |

## Changelog v1.25 → v1.26

| #   | Perubahan                                                                                                                                                                                                                                                                                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Daftar responden menjadi rangkuman hasil** (arahan pemilik 14 Des 2026): kolom No, ID, nama, usia, status, kecenderungan tertinggi dan terendah, serta kriteria dominan dibeli (FR-A-40). Kolom waktu mulai/selesai, durasi, flag, dan tombol detail dihapus dari daftar; klik baris membuka detail. |

## Changelog v1.24 → v1.25

| #   | Perubahan                                                                                                                                                                                                                                       |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Gambar unggahan disimpan sebagai WebP** (arahan pemilik 14 Des 2026): foto produk dan gambar soal, satuan maupun massal, sisi terpanjang ≤ 1200 px setelah diputar sesuai EXIF. Masukan tetap jpg/png/webp maks 2 MB. File lama tidak diubah. |

## Changelog v1.23 → v1.24

| #   | Perubahan                                                                                                                          |
| --- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Nama file ekspor** (arahan pemilik 14 Des 2026) dibuat mudah dibaca (§11). Rangkuman per responden memuat ID dan nama responden. |

## Changelog v1.22 → v1.23

| #   | Perubahan                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Ekspor rangkuman** (arahan pemilik 12 Des 2026), terpisah dari ekspor 8 sheet: `GET /api/admin/export/summary` (dashboard: Ringkasan progres dan kualitas, Tipe_Pembeli, Catatan; filter sama dengan panel Kecenderungan belanja) dan `GET /api/admin/respondents/:id/export` (Ringkasan profil, tipe, skor; Belanja). Rangkuman responden memuat nama (bukan tanggal lahir); sel teks aman formula; audit `ADMIN_EXPORT`; batas 5/menit. |
| 2   | Data demo dev menjadi 13 responden `[DEMO]` (ditambah satu responden selesai).                                                                                                                                                                                                                                                                                                                                                              |

## Changelog v1.21 → v1.22

| #   | Perubahan                                                                                                                                                                                                                                                                                          |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Panel "Hasil belanja" dihapus dari dashboard admin** (arahan pemilik 12 Des 2026: dinilai tidak terlalu penting). Hanya tampilan: `GET /api/admin/stats/shopping`, tes backend, dan ekspor Excel tidak berubah. Responden tetap dapat dianalisis lewat ekspor dan panel "Kecenderungan belanja". |

## Changelog v1.20 → v1.21

| #   | Perubahan                                                                                                                                                                                                                                                                                                         |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Halaman **Petunjuk pengisian** (`/petunjuk`) ditambahkan antara data diri dan survei; tombol "Lanjut ke survei" di data diri menuju halaman ini, lalu ke `/survei`.                                                                                                                                               |
| 2   | Halaman **Simulasi Belanja Online** (`/simulasi`) ditambahkan setelah survei terkirim dan sebelum `/belanja`. Nominal saldo diambil dari `saldoAwal` responden (bukan teks tetap). Keduanya halaman UI saja: tanpa status atau kolom baru; resume dengan kode lanjut tetap mendarat di `/survei` atau `/belanja`. |

## Changelog v1.19 → v1.20

| #   | Perubahan                                                                                                                                                                                                                                                                                                                                                                             |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Hapus responden terpilih** (arahan pemilik 9 Des 2026): kotak centang di Data Responden + "Hapus terpilih", dan tombol "Hapus responden ini" di detail. Konfirmasi ketik `HAPUS` + password admin; audit log `ADMIN_DELETE_RESPONDENTS` memuat ID responden saja. API: `POST /api/admin/respondents/delete` (1-100 id). Responden pratinjau tidak tersentuh. Tanpa kode error baru. |

## Changelog v1.18 → v1.19

| #   | Perubahan                                                                                                                                                                                                                                                                                                                                                   |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Profil kecenderungan belanja** dari 60 soal, dihitung saat dibaca (tanpa migrasi): skor 20 variabel (0-100), enam kecenderungan (H, K, S, I, W, P) dengan tingkat Rendah/Sedang/Tinggi, tipe pembeli utama atau "Campuran", penanda konsisten antara skala dan pilihan. Aturan: `docs/instrumen/pemetaan-konstruk.md` (**draf untuk ditinjau peneliti**). |
| 2   | Admin: kartu "Kecenderungan belanja" di detail responden (`profile` pada `GET /api/admin/respondents/:id`) dan panel dashboard dengan filter jenis kelamin, pendapatan, usia (<20, 20-24, 25-29, 30-39, 40+), pengelompokan, silang tipe × kriteria belanja, dan mutu skala (Cronbach α).                                                                   |
| 3   | **API:** `GET /api/admin/stats/profile` (`gender`, `pendapatan`, `usia`, `groupBy`, `includeFlagged`; Zod strict). Hanya responden `COMPLETED` non-pratinjau; respons bermasalah dikecualikan secara default. Tanpa kode error baru. Ekspor Excel tidak berubah (tetap 8 sheet).                                                                            |

## Changelog v1.17 → v1.18

| #   | Perubahan                                                                                                                                                                                                                                                                                                                                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Jenis kelamin kembali dikumpulkan** (arahan pemilik 9 Des 2026, untuk kebutuhan data penelitian): field `gender` (`LAKI_LAKI` / `PEREMPUAN`) wajib di data diri, dropdown "Jenis kelamin" tepat setelah tanggal lahir. Migrasi `008_respondent_gender.sql` menambah `respondents.gender` (TEXT + CHECK, nullable; responden lama berisi NULL).    |
| 2   | Ekspor §11: `Data_Responden` memuat kolom `Jenis_Kelamin` (label teks) tepat setelah `Usia`; kolom sesudahnya bergeser satu. Tetap 8 sheet.                                                                                                                                                                                                         |
| 3   | Admin: jenis kelamin tampil di detail responden, filter daftar responden (`gender`), dan grafik dashboard "Rata-rata total bayar per jenis kelamin" (`byGender` di `GET stats/shopping`). Disamarkan di log (`*.gender`). Tanpa kode error baru. Yang **tidak** kembali: `products.gender_tag`, produk dominan, kuota katalog (v1.7 tetap berlaku). |

## Changelog v1.16 → v1.17

| #   | Perubahan                                                                                                                                                                                                                                                                                                                                                            |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Lupa password admin** (FR-A-06): tautan "Lupa password?" di `/admin/login` mengirim link sekali pakai (30 menit) ke email akun lewat SMTP (env `SMTP_*`, `MAIL_FROM`). Respons selalu sama agar keberadaan akun tidak bocor. Endpoint publik `POST auth/forgot-password`, `POST auth/reset-password/verify`, `POST auth/reset-password`.                           |
| 2   | **Akses admin** (FR-A-07): beberapa akun admin **setara, tanpa peran**. Menu Akun, bagian Akses admin (`/admin/akun/akses`): daftar akun, tambah akun (email + password sementara, disarankan diganti setelah masuk), atur password sementara, nonaktifkan/aktifkan. Akun tidak dihapus. Endpoint `GET/POST admins`, `PATCH admins/:id`, `POST admins/:id/password`. |
| 3   | Sesi admin dicabut saat password direset/diatur ulang, akun dinonaktifkan, atau password sendiri diganti (perangkat lain keluar). Migrasi `007_admin_accounts_password_reset.sql`. Tanpa kode error baru.                                                                                                                                                            |

## Changelog v1.15 → v1.16

| #   | Perubahan                                                                                                                                                                                                                                                                                                                                                                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Pratinjau dengan titik mulai** (FR-A-50): admin memilih mulai dari **Data diri**, **Survei**, atau **Belanja**. Untuk Survei/Belanja, responden pratinjau dibuat otomatis dengan data diri tetap ("Pratinjau Admin"); Belanja melewati survei tanpa jawaban (`attention_passed` kosong). `POST /api/admin/preview/start` menerima `{ stage: 'START' \| 'SURVEY' \| 'SHOP' }` (default `START`). |

## Changelog v1.14 → v1.15

| #   | Perubahan                                                                                                                                                                                                                                                                                      |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Dashboard admin diperluas** (§6.2): grafik responden per hari (14/30 hari, waktu Jakarta), corong tahap pengisian, daftar "Perlu ditinjau" (terlalu cepat < 50% median, gagal cek perhatian, perangkat ganda), dan ringkasan hasil belanja. Dashboard analitik keluar dari backlog (§20 #7). |
| 2   | **API:** `GET /api/admin/stats?days=14\|30` menambah `daily`, `funnel`, `quality`; endpoint baru `GET /api/admin/stats/shopping`. Responden pratinjau tetap dikecualikan (FR-A-52).                                                                                                            |

## Changelog v1.13 → v1.14

| #   | Perubahan                                                                                                                                                                                                                                                                                                                      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Ongkir per produk** (`products.ongkir`, integer Rupiah ≥ 0, default 0 = gratis ongkir). Diatur admin per produk (sakelar "Gratis ongkir" + nominal) dan lewat kolom impor `ongkir`. Ongkir dihapus dari daftar di luar cakupan (§2.2).                                                                                       |
| 2   | **Ongkir ikut dihitung** (BR-03/BR-04): ongkir ditagih sekali per baris produk di keranjang, berapa pun qty. Total bayar = harga barang + ongkir, tetap ≤ saldo awal. `orders.total_belanja` = total bayar; kolom baru `orders.total_ongkir` dan `order_items.ongkir` (snapshot). Snapshot katalog lama tanpa ongkir dibaca 0. |
| 3   | **Tampilan:** kartu produk, quick view, keranjang, dan struk selalu menampilkan "Gratis ongkir" atau "Ongkir Rp X"; ringkasan keranjang/struk memisahkan harga barang, ongkir, dan total bayar.                                                                                                                                |
| 4   | **Ekspor** (§11): kolom baru `Transaksi_Belanja.Total_Ongkir`, `Detail_Item_Belanja.Ongkir`, `Katalog_Ditampilkan.Ongkir`, `Kamus_Produk.Ongkir`.                                                                                                                                                                              |

## Changelog v1.12 → v1.13

| #   | Perubahan                                                                                                                                                                                                                              |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Tema admin RetroWave diganti** tema "kertas & tinta" (§12.1): terang (default) dan gelap, diganti lewat tombol di header admin dan tersimpan di cookie `admin_theme`. Font admin = Plus Jakarta Sans (Bebas Neue + Poppins dihapus). |
| 2   | **Header admin** baru berisi tombol tema dan tombol **Keluar** (sebelumnya di sidebar dan popup Akun di HP). Menu Akun di HP kini tautan langsung.                                                                                     |

## Changelog v1.11 → v1.12

| #   | Perubahan                                                                                                                                                                                                                     |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Judul bagian tidak ditampilkan** ke responden di `/survei` (FR-S-01, §12.2), termasuk penanda "(lanjutan)". Bagian tetap membagi halaman (mode `SECTION`), tetap tampil di admin, dan tetap diekspor (`Kamus_Soal.Bagian`). |

## Changelog v1.10 → v1.11

| #   | Perubahan                                                                                                                                                                                                                                                  |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Batas tulis per responden** (§13.1): autosave jawaban, submit, ubah keranjang, dan checkout dibatasi 300 permintaan/menit per responden (`RATE_LIMITED`), menahan klien yang berulah tanpa mengganggu pengisian normal.                                  |
| 2   | **Uji beban** `pnpm loadtest` (§13.2): 500 responden virtual dari satu IP (daftar tersebar 10 dtk, lalu baca/autosave ±300 permintaan/dtk) terhadap DB uji; lulus bila p95 < 500 ms, 0 respons 5xx, 0 galat jaringan.                                      |
| 3   | `last_active_at` responden ditulis paling sering sekali per menit (mengurangi tulis DB per autosave).                                                                                                                                                      |
| 4   | `HASH_SALT` **wajib** (min. 16 karakter, bukan nilai contoh) saat server menyala (§14). Aset build `/assets` di-cache permanen (nama berisi hash).                                                                                                         |
| 5   | Aksesibilitas (§12.1): pemindaian otomatis **axe-core** (WCAG 2.0/2.1 A + AA) di semua halaman responden dan admin pada 360 & 1280 px sebagai bagian `pnpm test:e2e`. Tabel yang bisa digeser horizontal kini region berlabel yang dapat difokus keyboard. |
| 6   | `README.md`: setup lokal, perintah, coba dari HP, uji beban. Panduan deploy produksi ditunda atas keputusan pemilik.                                                                                                                                       |

## Changelog v1.9 → v1.10

| #   | Perubahan                                                                                                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Gambar soal opsional** (FR-S-12, FR-A-19a): satu gambar jpg/png/webp per soal (maks 2 MB, magic bytes, dinormalisasi sisi ≤ 1200 px, nama acak) + teks alternatif (maks 200). Migrasi `005`.                     |
| 2   | Gambar = bagian stimulus: ganti/lepas gambar pada soal berjawaban membuat **versi baru** (FR-A-12); versi baru karena teks berubah ikut membawa gambar. File lama dihapus hanya bila tidak dipakai versi mana pun. |
| 3   | **Unggah gambar soal massal** (FR-A-19b): nama file = kode soal, pratinjau lalu konfirmasi, opsi timpa (pola foto produk massal, `/admin/soal/gambar-massal`).                                                     |
| 4   | Ekspor `Kamus_Soal` (§11) + kolom `Gambar` (path file) dan `Gambar_Alt`.                                                                                                                                           |

## Changelog v1.8 → v1.9

| #   | Perubahan                                                                                                                                                                                                                        |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Instrumen 60 soal** (seed, §15.2): 40 skala Likert + 20 pilihan ganda A–F dalam 6 bagian, kode `V01_1` … `V20_3`. Sumber teks: `docs/instrumen/kuesioner-60.md` (+ `.xlsx` siap impor).                                        |
| 2   | **Jenis soal** `LIKERT` / `CHOICE` dan **bagian** (§5.3, §6.4, §8). Pilihan ganda: pilih satu, 2–6 opsi, satu opsi boleh ditandai "lain" (isian teks wajib, maks 200). Nilai jawaban tetap integer 1–6 (BR-01). Migrasi `004`.   |
| 3   | **Survei per halaman** (FR-S-01, FR-S-04, FR-S-07, FR-S-11): mode `SECTION` (bawaan, bagian > N dipecah rata) atau `FIXED` (N per halaman), N = 5/10/15 diatur admin (§6.3). Tombol Lanjut memeriksa soal kosong di halaman itu. |
| 4   | Acak urutan soal (FR-S-08) kini **di dalam bagian**; urutan bagian tetap. Versi soal (FR-A-12) juga dibuat bila jenis, opsi, atau opsi "lain" berubah.                                                                           |
| 5   | Ekspor (§11): sheet `Jawaban_Likert` → `Jawaban_Survei` (pilihan ganda = huruf, kolom `Soal_<kode>_Lain`); `Kamus_Soal` + `Jenis`, `Bagian`, `Opsi_A..F`, `Opsi_Lain`.                                                           |

## Changelog v1.7 → v1.8

| #   | Perubahan                                                                                                                                                                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Siap jaringan kantor** (satu IP publik untuk ratusan responden): penanda perangkat cookie `sv_device` (FR-X-05). Deteksi pengisian ganda (FR-X-04) kini per **perangkat**, bukan IP + User-Agent. Migrasi `003` menambah `respondents.device_hash`. |
| 2   | Rate limit responden **berlapis** (§13.1): ketat per perangkat (registrasi 10/menit, resume 5/menit) + plafon longgar per IP dari env (`RATE_LIMIT_REGISTER_PER_IP` 300, `RATE_LIMIT_RESUME_PER_IP` 60, `RATE_LIMIT_EVENTS_PER_IP` 5.000).            |
| 3   | Kapasitas (§13.2): `PG_POOL_MAX` (bawaan 20) + batas waktu koneksi 10 dtk; `/uploads` di-cache permanen (`immutable`). Env `APP_EXTRA_ORIGINS` dan skrip `dev:lan` (§14) untuk akses lewat IP/nama host tambahan.                                     |

## Changelog v1.6 → v1.7

| #   | Perubahan                                                                                                                                                                                                                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Gender dihapus total** (keputusan pemilik 8 Des 2026): kolom `respondents.gender`, `products.gender_tag`, `order_items.gender_tag`, `product_displays.is_dominant`, setting `catalogSize` & `dominantRatio` di-drop lewat migrasi `002`. BR-09 dihapus. Data gender lama hilang permanen (penyimpangan tercatat dari AGENTS §4.8). |
| 2   | **Data diri v2** (§5.2): nama, tanggal lahir, **pendapatan/uang saku per bulan** (6 rentang) dan **pengalaman PayLater** (6 opsi A–F), keduanya dropdown wajib.                                                                                                                                                                      |
| 3   | **Katalog seragam** (§10 ditulis ulang): setiap responden melihat **semua produk aktif**; urutan per responden diacak deterministik dengan seed (bila `randomizeCatalogOrder`), atau urut `kode` bila tidak.                                                                                                                         |
| 4   | Ekspor (§11): `Data_Responden` mengganti `Gender` dengan `Pendapatan_Per_Bulan` + `PayLater` (label teks); kolom `Tag_Gender`, `Dominan`, `Produk_Dominan_Untuk_Responden` dihapus. Tetap 8 sheet.                                                                                                                                   |
| 5   | Impor produk: kolom `tag_gender` dihapus dari template; file lama yang masih memuatnya tetap bisa diimpor, kolom diabaikan dengan peringatan.                                                                                                                                                                                        |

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

1. Mengumpulkan data diri dasar responden (nama, tanggal lahir → usia, jenis kelamin, rentang pendapatan, pengalaman PayLater) tanpa login.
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
- Pembayaran sungguhan, pilihan kurir/ongkir berbasis alamat, alamat, voucher, wishlist, review produk.
- Pencarian teks dan pengurutan (sort) katalog bagi responden (menghindari bias perilaku). Filter kategori boleh (P1).
- Multi-bahasa, admin dengan **peran berbeda** (sejak v1.17 sudah ada beberapa admin, tetapi semuanya setara), multi-survei paralel.
- Aplikasi mobile native.

---

## 3. Persona & Glosarium

| Istilah             | Definisi                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| **Responden**       | Pengguna publik yang mengisi survei dan simulasi belanja. Tanpa akun/login.                            |
| **Admin**           | Peneliti/pengelola yang login ke `/admin`. Satu peran.                                                 |
| **Saldo dummy**     | Uang simulasi (Rupiah, integer) yang diberikan ke responden, nilainya diatur admin.                    |
| **Kriteria produk** | Label karakter penawaran produk (mis. `DISKON_BESAR`). Menjadi dimensi utama analisis.                 |
| **Grup produk**     | Kumpulan varian dari "produk yang sama" dengan penawaran berbeda (mis. kemeja flanel Alfa/Beta/Gamma). |
| **Seed responden**  | Bilangan acak per responden agar urutan katalog bisa direproduksi saat refresh.                        |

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
| Font          | **@fontsource**: Plus Jakarta Sans (responden dan admin)                                                                                                                                             |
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
    Registrasi --> SURVEYING: Data lengkap & valid (respondent dibuat)
    Landing --> SURVEYING: Sesi aktif, status SURVEYING
    Landing --> SHOPPING: Sesi aktif, status SHOPPING
    SURVEYING --> SURVEYING: Autosave tiap jawaban
    SURVEYING --> SHOPPING: Semua soal wajib terisi (validasi server)
    SHOPPING --> SHOPPING: Ubah keranjang (validasi saldo server)
    SHOPPING --> COMPLETED: Checkout berhasil
    COMPLETED --> [*]
```

Status respondent di DB: `REGISTERED` (internal, singkat) → `SURVEYING` → `SHOPPING` → `COMPLETED`. Halaman yang diakses **harus sesuai status** (server-side guard dan redirect). Responden tidak dapat kembali ke tahap sebelumnya setelah submit survei, kecuali lewat aturan di §5.4.

### 5.2 Tahap 1 — Registrasi Data Diri (tanpa login)

**Field**

| Field         | Komponen              | Aturan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nama lengkap  | Text input            | Wajib, trim, 2–100 karakter, huruf/spasi/tanda baca umum                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Tanggal lahir | Datepicker            | Wajib, tidak boleh di masa depan, usia hasil hitung harus `MIN_AGE`–`MAX_AGE` (konstanta, default 10–100)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Jenis kelamin | Dropdown (`<select>`) | Wajib (v1.18). Label "Jenis kelamin", tepat setelah tanggal lahir. Kode: `LAKI_LAKI` (Laki-laki), `PEREMPUAN` (Perempuan). Disimpan di `respondents.gender`; responden lama (sebelum v1.18) berisi NULL.                                                                                                                                                                                                                                                                                                                                                                                           |
| Pendapatan    | Dropdown (`<select>`) | Wajib. Label "Pendapatan / uang saku per bulan". Kode: `LT_1JT` (< Rp1 juta), `1_3JT` (Rp1–2,9 juta), `3_5JT` (Rp3–4,9 juta), `5_7JT` (Rp5–6,9 juta), `7_10JT` (Rp7–9,9 juta), `GTE_10JT` (≥ Rp10 juta)                                                                                                                                                                                                                                                                                                                                                                                            |
| PayLater      | Dropdown (`<select>`) | Wajib. Label = pertanyaan lengkap "Apakah Anda pernah menggunakan layanan PayLater atau metode pembayaran sejenis (beli sekarang, bayar nanti) saat berbelanja online?". Opsi A–F: `AKTIF_SERING` (Ya, dan masih sering menggunakannya.), `SESEKALI` (Ya, tetapi hanya sesekali menggunakannya.), `PERNAH_BERHENTI` (Ya, pernah menggunakan, tetapi sekarang sudah tidak lagi.), `BELUM_TERTARIK` (Belum pernah, tetapi tertarik untuk menggunakannya.), `BELUM_TIDAK_TERTARIK` (Belum pernah dan tidak tertarik menggunakannya.), `TIDAK_TAHU` (Belum mengetahui atau memahami layanan PayLater.) |

**Requirement**

- **FR-R-01** Usia dihitung otomatis dari tanggal lahir berdasarkan tanggal server (`Asia/Jakarta`) dan disimpan di kolom `usia`.
- **FR-R-02** _Lengkapi yang kosong:_ jika responden menekan "Lanjut" saat ada field kosong/invalid, sistem **tidak mengirim**, menandai field yang kurang (border merah + pesan), dan fokus ke field kosong pertama. Draft isian disimpan di `localStorage` (hanya nama, tgl lahir, jenis kelamin, pendapatan, PayLater; kunci `survei.registrationDraft.v2`; tanpa token) sehingga refresh tidak menghapus isian.
- **FR-R-03** Respondent dibuat di server **hanya setelah** semua field valid. Server mengembalikan cookie sesi `rid` (HttpOnly, Secure di produksi, SameSite=Lax, 12 jam, diperpanjang setiap aktivitas; lihat §5.5).
- **FR-R-04** Tombol "Lanjut ke Survei" aktif setelah kelima field terisi; pesan validasi spesifik (mis. tanggal di masa depan) tampil saat menekan tombol (validasi klien + validasi server).
- **FR-R-07** Jenis kelamin, pendapatan, dan PayLater adalah data pribadi: tidak dikembalikan di respons registrasi dan disamarkan di log server.
- **FR-R-05** Jika survei ditutup admin (`surveyOpen = false`), landing menampilkan halaman "Survei sedang ditutup" dan registrasi baru ditolak (HTTP 403 kode `SURVEY_CLOSED`). Responden yang sudah berjalan tetap boleh menyelesaikan.
- **FR-R-06** Setelah data diri tersimpan tampil animasi karcis "Data diri lengkap" yang sobek sendiri ke halaman Petunjuk (`/petunjuk`). Tidak ada kode atau langkah yang harus disimpan responden.

### 5.3 Tahap 2 — Survei (Likert 1–6 dan pilihan ganda)

**Format**

- Dua jenis soal (v1.9): **`LIKERT`** dan **`CHOICE`** (pilihan ganda, pilih satu).
- Likert: skala genap 1–6, tanpa titik netral. Nilai disimpan sebagai integer 1–6. Label default: `1 = Sangat tidak setuju` … `6 = Sangat setuju`; admin dapat mengubah label tiap angka **per soal** (opsional, fallback ke default).
- Pilihan ganda: 2–6 opsi (A–F); nilai disimpan sebagai **nomor opsi** (A = 1 … F = 6). Satu opsi boleh ditandai sebagai opsi **"lain"**: bila dipilih, responden wajib menulis jawabannya (`otherText`, maks 200 karakter, di-trim). Berpindah ke opsi lain menghapus isian itu.
- Soal boleh punya **bagian** (`section`, maks 100 karakter); soal berurutan dengan bagian sama dikelompokkan.
- Soal sama untuk semua responden.

**UI/UX (mobile-first, gamified ringan)**

- **FR-S-01** Soal tampil **per halaman** (v1.9). Susunan halaman memakai fungsi bersama `buildPages` (`shared/src/survey-pages.js`): mode `SECTION` = satu bagian satu halaman, bagian lebih panjang dari N dipecah rata (15 soal, N = 10 → 8 + 7); mode `FIXED` = potong tiap N soal. Judul bagian **tidak** ditampilkan ke responden; bagian hanya menentukan pembagian halaman (v1.12). Tiap kartu: nomor soal, teks soal, lalu 6 tombol _pill_ (min. 48×48 px, Likert) atau daftar opsi A–F (min. 48 px tinggi, pilihan ganda).
- **FR-S-02** Pill terpilih berubah warna dengan animasi singkat (scale + warna); kartu yang sudah terjawab menampilkan indikator centang.
- **FR-S-03** _Auto-advance:_ setelah memilih, halaman _smooth-scroll_ ke kartu belum terjawab berikutnya (delay ±350 ms). Nonaktif jika `prefers-reduced-motion`.
- **FR-S-04** **Sticky progress bar** di atas: "Halaman x dari y" + "X dari N soal terjawab" + bar. Soal pilihan-lain tanpa isian belum dihitung terjawab.
- **FR-S-05** **Autosave:** setiap pemilihan mengirim `PUT /api/survey/answers/:questionId` (optimistic UI; jika gagal tampil toast "Gagal menyimpan, mencoba lagi…" dan retry dengan backoff, maksimal 3 kali; indikator status simpan kecil "Tersimpan ✓" di header).
- **FR-S-06** Navigasi keyboard: pill dan opsi berupa `radiogroup`; angka `1–6` (Likert) atau huruf `A–F` (pilihan ganda) memilih nilai pada kartu yang sedang fokus; tombol panah berpindah pilihan.
- **FR-S-07** Tombol **Kembali/Lanjut** di bawah halaman. Lanjut memeriksa soal di halaman itu: bila ada yang kosong (termasuk opsi "lain" tanpa isian) → tetap di halaman, pesan "Ada X soal di halaman ini yang belum diisi.", soal kosong ditandai merah dan fokus pindah ke soal kosong pertama. Halaman aktif disimpan di `sessionStorage` (refresh kembali ke halaman yang sama), tetapi tidak pernah melewati halaman pertama yang belum lengkap menurut server. Halaman terakhir menampilkan tombol "Lanjut ke simulasi belanja" yang selalu bisa ditekan. Saat ditekan: panggil `POST /api/survey/submit`. Jika ada soal kosong → batal navigasi, toast "Masih ada X soal yang belum diisi", _smooth-scroll_ ke soal kosong pertama, kartu tersebut bergetar/disorot 1,5 detik, dan seluruh soal kosong diberi tanda merah.
- **FR-S-08** Jika diaktifkan admin (`randomizeQuestionOrder`), urutan soal diacak **di dalam tiap bagian** (urutan bagian tetap; tanpa bagian = acak seluruhnya seperti sebelumnya) per responden dengan seed responden dan **disimpan** di `Respondent.questionOrder` (stabil saat refresh). Soal pengecekan perhatian tidak ditaruh di posisi pertama/terakhir.

**Kualitas data**

- **FR-S-09** Mendukung `isAttentionCheck` (dengan `expectedValue`). Hasil lulus/gagal disimpan di `Respondent.attentionPassed`. **Tidak memblokir** responden; hanya flag untuk analisis.
- **FR-S-10** Mendukung `isReverseCoded` (penanda saja). Data mentah **tidak dibalik** di ekspor; penanda dicantumkan di `Kamus_Soal`. Attention check dan reverse-coded hanya untuk soal Likert.
- **FR-S-11** Autosave isian "lain" memakai jeda 600 ms setelah berhenti mengetik (dan langsung saat kolom kehilangan fokus atau pindah halaman). Satu soal hanya punya satu permintaan simpan berjalan; perubahan berikutnya digabung sehingga jawaban terakhir yang tersimpan. Autosave boleh menyimpan opsi "lain" tanpa teks; **submit** menghitungnya sebagai soal kosong.
- **FR-S-12** (v1.10) Soal boleh bergambar. Gambar tampil di bawah teks soal dalam bingkai rasio 4:3 terkunci (tidak menggeser tata letak saat dimuat), `object-fit: contain` agar stimulus utuh, `loading="lazy"`, dan teks alternatif dari admin (bawaan "Gambar untuk soal N"). Lebar maksimal kartu; tidak boleh menimbulkan geser horizontal di 360 px. Bila gagal dimuat, tampil pesan pengganti dan soal tetap bisa dijawab.

### 5.4 Tahap 3 — Simulasi Belanja

**Layout**

- Header sticky "Dompet": tampilkan `Saldo: Rp 500.000` (sisa), jumlah item keranjang, tombol keranjang. Angka saldo beranimasi (count) saat berubah.
- Grid katalog responsif (2 kolom mobile, 3–4 desktop). Kartu produk: foto, nama, kategori, harga coret + harga diskon + lencana `-30%` (jika ada diskon), keterangan ongkir ("Gratis ongkir" atau "Ongkir Rp X", v1.14), rating `★ 4.8`, `1,2rb+ terjual`, tombol "+ Keranjang".
- **Quick View Modal** saat kartu diklik: foto besar, atribut lengkap, deskripsi **hanya jika terisi** (jika kosong, tidak ada kotak kosong), kontrol kuantitas, tombol tambah.
- Keranjang: panel samping (desktop) / bottom sheet (mobile): daftar item, ubah qty, hapus, subtotal, total, sisa saldo, tombol **"Beli / Selesaikan Pembelian"**.

**Requirement**

- **FR-B-01** Katalog dibangun server-side dengan algoritma §10 pada kunjungan pertama ke tahap ini dan **disimpan** (`ProductDisplay`) sehingga refresh menampilkan katalog dan urutan yang sama.
- **FR-B-02** Saldo awal = nilai `Setting.saldoAwal` pada saat responden masuk tahap SHOPPING, **disalin (snapshot)** ke `Respondent.saldoAwal`. Perubahan setting setelahnya tidak memengaruhi responden berjalan.
- **FR-B-03** Operasi keranjang (`PUT /api/shop/cart/items/:productId`) divalidasi server: produk harus ada di katalog responden, `0 ≤ qty ≤ maxQtyPerProduct`, dan **total keranjang ≤ saldoAwal**. Jika melanggar → HTTP 422 kode `INSUFFICIENT_BALANCE`; klien menampilkan toast _"Maaf, sisa uang dummy Anda tidak mencukupi"_, produk **tidak** masuk keranjang, dan event `INSUFFICIENT_BALANCE` dicatat.
- **FR-B-04** Harga yang dipakai = `hargaDiskon` jika ada, selain itu `hargaNormal`. Harga dihitung di server dari data produk, **tidak pernah** dari input klien.
- **FR-B-05** Menambah/mengurangi/menghapus item memperbarui saldo secara real-time (optimistic UI dengan rollback bila server menolak).
- **FR-B-06** Keranjang tersimpan di server (`CartItem`), sehingga refresh atau membuka lagi di browser yang sama memulihkan keranjang.
- **FR-B-07** Checkout (`POST /api/shop/checkout`): keranjang minimal 1 item; ada dialog konfirmasi "Selesaikan pembelian? Setelah ini tidak bisa diubah." Operasi **idempoten** (pemanggilan ulang mengembalikan order yang sama) dan atomik dalam satu transaksi DB.
- **FR-B-08** Setelah checkout status menjadi `COMPLETED`; keranjang tidak bisa diubah lagi.
- **FR-B-09** _(P1)_ Filter kategori (chip) tanpa sorting; penggunaan filter dicatat sebagai event.
- **FR-B-10** Peringatan keluar halaman (`beforeunload`) aktif di tahap SURVEYING dan SHOPPING. Catatan: data sudah tersimpan di server; peringatan hanya UX tambahan dan bersifat _best-effort_ (teks ditentukan browser).

### 5.5 Sesi responden

- **FR-X-01** Membuka `/`, `/mulai`, atau `/ditutup` di browser yang masih punya sesi aktif dan belum selesai langsung mengalihkan ke tahap terakhir (`nextRoute` dari server). Sesi `COMPLETED` melihat beranda biasa dan boleh mendaftar lagi.
- **FR-X-02** Sesi berlaku **12 jam sejak aktivitas terakhir** (`respondents.last_active_at`), ditegakkan di server. Setiap request yang sah memperpanjang cookie `rid`. Sesi yang kedaluwarsa dijawab 401 dan responden mulai dari data diri. Tidak ada pemulihan lintas perangkat.
- **FR-X-03** Sesi `COMPLETED` yang membuka halaman tahap survei atau belanja diarahkan ke halaman struk (read-only).
- **FR-X-04** _Deteksi pengisian ganda:_ simpan `ipHash`, `uaHash`, dan `deviceHash` (SHA-256 + salt dari env). Jika **perangkat yang sama** (`deviceHash`) dipakai oleh lebih dari 1 respondent asli, set `dupFlag = true` pada semuanya (tidak memblokir; hanya penanda untuk admin). IP + User-Agent **tidak** dipakai untuk flag karena satu kantor berbagi IP dan browser seragam. Batasan: orang yang sama dengan perangkat berbeda tidak terdeteksi; satu komputer bersama yang dipakai bergantian akan tertandai.
- **FR-X-05** _Penanda perangkat:_ registrasi memastikan cookie `sv_device` (16 byte CSPRNG, hex 32, HttpOnly, SameSite=Lax, Secure di produksi, 1 tahun). Nilai hilang/rusak diganti baru. DB hanya menyimpan hash ber-salt-nya.

### 5.6 Tahap 4 — Selesai (Thank You + Struk)

- Ringkasan struk: saldo awal, total belanja, sisa saldo, daftar item (nama, qty, harga satuan, subtotal), waktu transaksi.
- Pesan terima kasih atas partisipasi penelitian.
- Tidak ada tombol untuk mengulang survei.

---

## 6. Dashboard Admin (`/admin`)

### 6.1 Autentikasi & proteksi

- **FR-A-01** Semua rute `/admin/**` dan `/api/admin/**` (kecuali login) dilindungi middleware; tanpa sesi valid → redirect `/admin/login` (halaman) atau 401 (API).
- **FR-A-02** Login email + password. Setelah 5 kegagalan beruntun akun terkunci 15 menit (`lockedUntil`). Rate limit per IP.
- **FR-A-03** **Admin seeder:** akun awal dibuat dari env `ADMIN_EMAIL` dan `ADMIN_PASSWORD` saat `pnpm db:seed`. **Dilarang** hardcode password default di repo. Akun dengan password awal atau sementara ditandai `mustChangePassword = true`; penggantian disarankan dan **tidak dipaksakan** (akun langsung masuk ke Dashboard). Penanda menjadi `false` setelah admin mengganti password.
- **FR-A-04** Menu ganti password (minimal 10 karakter, validasi password lama).
- **FR-A-05** Cookie sesi admin HttpOnly, Secure (produksi), SameSite=Lax, kedaluwarsa 8 jam. Semua request mutasi memverifikasi header `Origin` (proteksi CSRF). v1.17: JWT memuat `ver` = `admin_users.session_version`; versi dinaikkan untuk mencabut semua sesi akun (reset password, password sementara, nonaktif, ganti password sendiri; perangkat yang mengganti menerima cookie baru).
- **FR-A-06** (v1.17) **Lupa password:** tautan "Lupa password?" di halaman login → `/admin/lupa-password` (isi email) → server membuat token 32 byte CSPRNG, menyimpan **hash SHA-256** saja, berlaku **30 menit**, sekali pakai; token lama akun itu dibatalkan. Link `APP_URL/admin/reset-password?token=…` dikirim lewat SMTP. Respons selalu sama (email terdaftar atau tidak, akun nonaktif tidak dikirimi). Rate limit 3 per 15 menit per IP dan per email; verifikasi/reset 10 per 15 menit per IP. Halaman reset memindahkan token dari URL ke `sessionStorage`, meminta password baru (min. 10) dua kali; sukses → semua sesi akun dicabut, `mustChangePassword = false`, kunci login dihapus, audit `ADMIN_RESET_PASSWORD`. Tanpa SMTP: di luar produksi link dicetak ke log server; di produksi dicatat sebagai error.
- **FR-A-07** (v1.17) **Akses admin** (`/admin/akun/akses`): daftar semua akun (email, aktif/nonaktif, wajib ganti password, login terakhir, pembuat). Semua admin aktif **setara** dan boleh: menambah akun (email bebas, tidak harus alamat asli; password sementara min. 10; `mustChangePassword = true`), mengatur password sementara akun lain (jalur pemulihan untuk email palsu), menonaktifkan/mengaktifkan akun lain. Tidak bisa mengubah status/password akun sendiri dari sini (409 `CONFLICT`); admin aktif terakhir tidak bisa dinonaktifkan. Akun **tidak dihapus** agar `audit_logs.actor` tetap bermakna; akun nonaktif tidak bisa login dan sesinya langsung berakhir. Audit `ADMIN_CREATE_ADMIN`, `ADMIN_SET_TEMP_PASSWORD`, `ADMIN_DEACTIVATE_ADMIN`, `ADMIN_ACTIVATE_ADMIN`.

### 6.2 Dashboard ringkas

Kartu statistik: total responden, per status, selesai, rata-rata durasi, jumlah `dupFlag`, jumlah gagal attention check, status survei (buka/tutup).

v1.15, panel tambahan (semua tanpa responden pratinjau, tanpa nama/tanggal lahir):

- **Responden per hari:** kolom = mendaftar (`started_at`), garis = selesai (`finished_at`), per tanggal Asia/Jakarta, pilihan 14 atau 30 hari; hari tanpa data = 0. Tabel angka tersedia untuk pembaca layar.
- **Tahap pengisian:** daftar → selesai survei (`survey_done_at` atau status `SHOPPING`/`COMPLETED`) → mengisi keranjang (punya item keranjang atau order) → checkout; persen dari semua yang mendaftar dan jumlah yang berhenti per tahap.
- **Perlu ditinjau:** maks 10 responden terbaru dengan alasan: terlalu cepat (durasi selesai < 50% median durasi responden selesai), gagal cek perhatian, atau `dupFlag`; tautan ke detail. Penanda saja, tidak menghapus/mengubah data.
- ~~**Hasil belanja**~~ (**dihapus dari tampilan dashboard sejak v1.22**; data tetap tersedia lewat `GET stats/shopping` dan ekspor; dulu hanya responden yang checkout): jumlah checkout; rata-rata total bayar, sisa saldo, ongkir; jumlah responden yang pernah kena saldo kurang; qty & pembeli per kriteria dan per kategori; 5 produk paling banyak dibeli; peluang dibeli produk gratis ongkir vs berongkir (dibeli ÷ kali tampil di katalog); rata-rata total bayar per pendapatan dan per PayLater.
- **Kecenderungan belanja** (v1.19, responden `COMPLETED` non-pratinjau): sebaran tipe pembeli (persen jumlah 100, metode sisa terbesar), tabel tipe dan rata-rata skor per kelompok (jenis kelamin, pendapatan, usia, atau jenis kelamin × usia; n < 5 berlabel sampel kecil), silang tipe × kriteria dominan terbeli, dan mutu skala Cronbach α (mulai 30 responden). Respons bermasalah dikecualikan kecuali saklar dinyalakan.

### 6.3 Pengaturan (`Setting`, satu baris)

| Pengaturan               | Default | Keterangan                                          |
| ------------------------ | ------- | --------------------------------------------------- |
| `saldoAwal`              | 500000  | Rp, integer ≥ 0                                     |
| `maxQtyPerProduct`       | 5       | Batas kuantitas per produk                          |
| `surveyOpen`             | true    | Tombol buka/tutup survei                            |
| `randomizeQuestionOrder` | false   | Acak urutan soal per responden                      |
| `randomizeCatalogOrder`  | true    | Acak urutan tampil katalog per responden            |
| `paginationMode`         | SECTION | `SECTION` (per bagian) / `FIXED` (v1.9)             |
| `questionsPerPage`       | 10      | Maks soal per halaman: 5, 10, atau 15               |
| `autoCloseDays`          | 2       | Hari tidak aktif sebelum dianggap selesai; 0 = mati |

Ukuran katalog tidak lagi diatur: katalog = semua produk aktif (§10, v1.7). Setiap perubahan dicatat (audit sederhana: siapa, kapan, nilai lama → baru) di `AuditLog`.

### 6.4 Manajemen Soal (CRUD + Impor)

- **FR-A-10** Tambah, edit, nonaktifkan/hapus (soft delete), urutkan (drag-and-drop + tombol naik/turun). Input manual CRUD tetap ada dan berdampingan dengan impor.
- **FR-A-11** Field: jenis (`LIKERT`/`CHOICE`), bagian (opsional), teks soal, aktif/nonaktif. Likert: label skala 1–6 (opsional), `isReverseCoded`, `isAttentionCheck` + `expectedValue` (1–6). Pilihan ganda: opsi 2–6 (A–F, maks 200 karakter, tidak boleh kosong) + nomor opsi "lain" (opsional, ≤ jumlah opsi).
- **FR-A-12** **Versi soal:** jika soal sudah memiliki jawaban dan teks, jenis, opsi, opsi "lain", atau gambarnya diubah (bagian dan teks alternatif gambar saja tidak), sistem membuat **versi baru** (baris baru dengan `code` sama, `version + 1`), versi lama `isCurrent = false`. Jawaban lama tetap menunjuk versi lama. Kode soal (`Q01`, `Q02`, …) stabil dan dipakai sebagai nama kolom ekspor.
- **FR-A-19a** (v1.10) **Gambar soal:** di form edit soal, admin mengunggah, mengganti, atau melepas satu gambar (jpg/png/webp, maks 2 MB, divalidasi magic bytes, dinormalisasi sisi terpanjang ≤ 1200 px, nama file acak) dan mengisi teks alternatif (maks 200). Gambar baru bisa diunggah setelah soal disimpan. Unggah/lepas langsung diproses server; pada soal berjawaban menghasilkan versi baru (FR-A-12) dan form berpindah ke versi itu. File lama dihapus hanya bila tidak dipakai baris soal lain. Endpoint `POST/DELETE /api/admin/questions/:id/image`; audit `ADMIN_UPLOAD_QUESTION_IMAGE` / `ADMIN_DELETE_QUESTION_IMAGE`.
- **FR-A-19b** (v1.10) **Unggah gambar massal** (`/admin/soal/gambar-massal`): nama file tanpa ekstensi = kode soal (huruf besar/kecil sama). Pratinjau menampilkan cocok / kode tidak ada / gagal validasi (termasuk kode ganda dalam satu unggahan) tanpa menyimpan apa pun; konfirmasi menyimpan dalam satu transaksi, soal dicari ulang lewat kode saat commit, opsi "timpa" mati secara bawaan. Maks 100 file × 2 MB. Endpoint `POST questions/images/preview`, `POST questions/images/commit`, `GET questions/images/file`; audit `ADMIN_IMPORT_QUESTION_IMAGES`.
- **FR-A-13** Soal yang sudah punya jawaban **tidak pernah dihapus permanen** (hanya soft delete / nonaktif). Peringatan jelas ditampilkan sebelum nonaktif.
- **FR-A-14** Perubahan soal **tidak dikunci**. Selama ada responden asli berstatus `SURVEYING` yang belum dianggap selesai, halaman Soal menampilkan peringatan berisi jumlahnya dan bahwa mereka tetap mengisi versi lama (urutan soal beku). (v1.29) Responden yang belum `COMPLETED` **dianggap selesai** bila tidak aktif lebih dari `autoCloseDays` hari (0 = mati) atau bila admin menekan "Selesaikan semua" (konfirmasi dulu; `closed_at`). Ini tidak mengubah status, data, filter, atau ekspor, dan batal sendiri begitu responden aktif lagi.

**Impor massal soal (Excel `.xlsx` / CSV)**

- **FR-A-15** Tombol "Unduh template" menghasilkan file `.xlsx` dengan header standar, satu baris contoh, dan sheet "Petunjuk" (aturan + contoh). Kolom template:

  | Kolom                | Wajib       | Aturan                                                                                                                     |
  | -------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------- |
  | `kode_soal`          | Tidak       | Opsional. Kosong = soal baru dengan kode otomatis berikutnya (`Q01`, `Q02`, ...). Terisi = perbarui soal aktif berkode itu |
  | `jenis`              | Tidak       | `likert`/`pilihan` (default `likert`; file tanpa kolom ini tetap sah)                                                      |
  | `bagian`             | Tidak       | Judul bagian, maks 100 karakter                                                                                            |
  | `teks_soal`          | Ya          | Teks soal, maks 500 karakter                                                                                               |
  | `label_1`..`label_6` | Tidak       | Label skala opsional (mis. "Sangat tidak setuju" s.d. "Sangat setuju")                                                     |
  | `reverse_coded`      | Tidak       | `ya`/`tidak` (default `tidak`)                                                                                             |
  | `attention_check`    | Tidak       | `ya`/`tidak` (default `tidak`)                                                                                             |
  | `nilai_diharapkan`   | Kondisional | Wajib integer 1–6 bila `attention_check = ya`; kosong bila bukan attention check                                           |
  | `aktif`              | Tidak       | `ya`/`tidak` (default `ya`)                                                                                                |
  | `opsi_a`..`opsi_f`   | Kondisional | Wajib untuk `pilihan`: minimal 2, diisi berurutan mulai `opsi_a`, maks 200 karakter. Harus kosong untuk `likert`           |
  | `opsi_lain`          | Tidak       | Huruf opsi "lain" (A–F) yang terisi. `reverse_coded`/`attention_check` = `ya` ditolak untuk `pilihan`                      |

- **FR-A-16** Alur 2 langkah: (1) **Unggah & pratinjau** → server mem-parse dan memvalidasi per baris, mengembalikan ringkasan (jumlah baru/diubah, error per baris dengan nomor baris, peringatan teks ganda dan ketiadaan attention check); **tidak ada data disimpan**. (2) **Konfirmasi** → simpan baris valid. Admin dapat memilih "Batalkan" atau "Simpan hanya baris valid".
- **FR-A-17** Urutan soal mengikuti urutan baris file; soal baru ditambahkan di akhir. Soal yang tidak ada di file **TIDAK** dihapus/dinonaktifkan.
- **FR-A-18** Soal yang sudah ada dan teks/jenis/opsi/penandanya berubah: bila sudah punya jawaban → buat **versi baru** (code sama, `version + 1`, versi lama `isCurrent = false`); bila belum punya jawaban → update langsung. Perubahan dicatat di `AuditLog`.
- **FR-A-19** Endpoint: `GET /api/admin/questions/import/template`, `POST /api/admin/questions/import/preview`, `POST /api/admin/questions/import/commit` (memakai `importToken` sementara, transaksi tunggal). Batas: 5 MB, 500 baris, hanya sheet pertama, format `.xlsx`/`.csv`, parsing dengan `exceljs`, sel dibaca sebagai data (bukan formula).

### 6.5 Manajemen Produk (CRUD + Impor)

- **FR-A-20** Form: kode produk (unik), grup produk, nama, kategori, harga normal, harga diskon (opsional, harus < harga normal), rating (0.0–5.0, 1 desimal), jumlah terjual, tipe kriteria, foto, deskripsi (opsional), aktif.
- **FR-A-21** Lencana diskon dihitung otomatis: `round((1 - diskon/normal) * 100)`.
- **FR-A-22** Upload foto: jpg/png/webp, maks 2 MB, verifikasi tipe lewat _magic bytes_ (bukan hanya ekstensi), nama file di-generate acak, dimensi dinormalisasi (maks 1200 px sisi panjang) dan disimpan sebagai WebP (v1.25). Jika tanpa foto → placeholder.
- **FR-A-23** Tabel produk: pencarian, filter (kategori, kriteria, grup, aktif), pagination. Ringkasan di atas tabel: total produk, jumlah produk aktif (= isi katalog setiap responden), dan jumlah per kriteria.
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
| `harga_normal`   | Ya    | Integer > 0                                                                                                                                                                                                                                                                                                                                                                                                        |
| `harga_diskon`   | Tidak | Integer, 0 < x < harga_normal                                                                                                                                                                                                                                                                                                                                                                                      |
| `rating`         | Ya    | 0–5, boleh 1 desimal                                                                                                                                                                                                                                                                                                                                                                                               |
| `ongkir`         | Tidak | Integer 0–1.000.000, kosong = 0 (gratis ongkir) (v1.14)                                                                                                                                                                                                                                                                                                                                                            |
| `jumlah_terjual` | Ya    | Integer ≥ 0                                                                                                                                                                                                                                                                                                                                                                                                        |
| `tipe_kriteria`  | Ya    | Salah satu nilai di §8.2 (case-insensitive)                                                                                                                                                                                                                                                                                                                                                                        |
| `foto_url`       | Tidak | URL https referensi (opsional). **Hanya dipakai bila produk belum punya foto upload**. v1.1/v1.3: cukup **simpan URL referensi** tanpa mengunduh (keputusan M5, lihat `docs/DECISIONS.md`). Tampilkan peringatan di UI impor bahwa link luar tidak dijamin permanen dan link Google Drive/halaman biasa **bukan** URL gambar langsung (tampilkan status/peringatan ini di pratinjau impor bila `foto_url` terisi). |
| `deskripsi`      | Tidak | Maks 1000                                                                                                                                                                                                                                                                                                                                                                                                          |
| `aktif`          | Tidak | `ya`/`tidak`, default `ya`                                                                                                                                                                                                                                                                                                                                                                                         |

### 6.6 Responden & Ekspor

- **FR-A-40** Tabel responden (v1.26): No (urutan tampil, berlanjut antar halaman), ID, nama, usia, status, kecenderungan tertinggi dan terendah beserta skornya (skor sama dengan detail; `-` bila belum cukup data), kriteria dominan produk yang dibeli (`-` bila belum checkout). Klik baris membuka detail (jawaban, katalog tampil, keranjang/transaksi, timeline event). Waktu, durasi, dan flag (`dupFlag`, `attentionPassed = false`) hanya di detail. (v1.29) Di bawah status yang belum selesai tampil sampai mana pengerjaannya: "23 dari 60 soal", "Belum menjawab", atau "Survei lengkap, belum checkout".
- **FR-A-41** Filter status/tanggal, pencarian nama, sortir, pagination server-side.
- **FR-A-42a** (v1.23, v1.27) **Ekspor rangkuman** Excel ringkas: tombol di panel Kecenderungan belanja (mengikuti filter panel, tanpa nama), di menu Data & Ekspor (mengikuti filter menu; angka progres, kualitas, dan tipe pembeli dihitung dari responden yang cocok, ditambah sheet `Daftar_Responden`: No, ID, nama, usia, status, kecenderungan belanja, kecenderungan tertinggi dan terendah beserta skor, kriteria dominan dibeli), dan "Ekspor rangkuman" di detail responden. Tanggal lahir tidak pernah ada di rangkuman.
- **FR-A-42** (v1.27) Menu **Data & Ekspor**: tombol **Ekspor Excel** (`.xlsx`, 8 sheet, §11) dan **CSV per sheet** (`?format=csv&sheet=...`), keduanya hanya berisi responden yang cocok dengan filter FR-A-46. `Kamus_Soal` dan `Kamus_Produk` tidak disaring. Tombol nonaktif bila tidak ada responden yang cocok.
- **FR-A-46** (v1.27) Filter menu Data & Ekspor, langsung berlaku: status, tanggal daftar (WIB, inklusif), jenis kelamin, kelompok usia, pendapatan, PayLater, kecenderungan tertinggi (enam pilihan, definisi sama dengan FR-A-40; responden tanpa skor tidak cocok), dan centang "Buang data bermasalah" (duplikat, gagal cek perhatian, atau terlalu cepat seperti panel mutu dashboard; bawaan: ikut). Daftar responden yang cocok (No, ID, nama, usia, jenis kelamin, status, tanggal daftar, kecenderungan tertinggi) tampil 20 per halaman; klik baris membuka detail.
- **FR-A-47** (v1.28) **Panduan kecenderungan**: Excel 9 sheet (`Cara_Membaca`, `Ringkasan_6_Tipe`, satu sheet per kecenderungan, `Daftar_Pustaka`) berisi arti, temuan jurnal berhalaman PDF, tafsiran aplikasi yang ditandai terpisah, dan soal skala penyusun (teks soal aktif). Tanpa data responden, tidak mengikuti filter, tetap bisa diunduh walau tidak ada responden yang cocok; audit `ADMIN_EXPORT`, batas ekspor 5/menit.
- **FR-A-44** (v1.19) Detail responden memuat kartu profil kecenderungan belanja (tipe utama, skor enam kecenderungan, prioritas, kriteria dominan belanja); "Belum cukup data" bila soal skala belum terjawab.
- **FR-A-45** (v1.20) Hapus responden terpilih: centang baris di daftar (atau tombol di detail), dialog konfirmasi `HAPUS` + password admin, maks 100 id sekali hapus. Menghapus responden + turunannya; soal, produk, pengaturan tidak tersentuh. Dicatat di `AuditLog` dengan ID saja.
- **FR-A-43** **Zona bahaya:** "Hapus data uji coba" — menghapus responden dan seluruh data turunannya (jawaban, katalog, keranjang, order, event). Memerlukan mengetik kata `HAPUS` dan password admin. Dicatat di `AuditLog`. Tidak menghapus soal/produk/setting.

### 6.7 Pratinjau Responden (v1.5)

- **FR-A-50** Menu admin **Pratinjau** (`/admin/pratinjau`): admin menjalankan **halaman & API responden yang asli** (`/mulai` → `/survei` → `/belanja` → `/selesai`) sebagai responden bertanda `isPreview = true`. Tidak ada salinan UI terpisah. v1.16: admin memilih titik mulai **Data diri** (`/mulai`), **Survei** (`/survei` halaman 1), atau **Belanja** (`/belanja`); dua pilihan terakhir membuat responden pratinjau otomatis dengan data diri tetap (nama "Pratinjau Admin", tanggal lahir 1 Jan 2000, pendapatan dan PayLater opsi pertama), saldo awal dari Pengaturan; Belanja melewati survei tanpa jawaban (hanya untuk responden pratinjau).
- **FR-A-51** Pratinjau aktif hanya bila cookie `preview_mode` **dan** sesi admin valid. Pratinjau boleh mendaftar walau `surveyOpen = false`, sehingga alur aman adalah: tutup survei → ubah soal/produk/setting → pratinjau → buka survei.
- **FR-A-52** Responden pratinjau **dikecualikan** dari dashboard, daftar responden, ekspor (semua sheet, termasuk kolom soal), hitungan responden aktif, dan deteksi duplikat (tidak menandai maupun ditandai `dupFlag`). Detail per responden tetap bisa dibuka dari menu Pratinjau.
- **FR-A-53** Layar responden menampilkan penanda melayang "Pratinjau" di tepi kiri (tidak menggeser tata letak, tidak menutupi kontrol) dengan tombol **Keluar pratinjau** (`POST /api/preview/stop`, menghapus cookie pratinjau dan sesi responden). Di bawah 1024 px penanda berupa strip 14 px; ketuk strip untuk membuka panel berisi tombol Keluar (Escape menutup panel). Di layar lebar tab selalu terbuka.
- **FR-A-54** **Hapus data pratinjau** (`POST /api/admin/preview/purge`, wajib mengetik `HAPUS`) menghapus hanya responden `isPreview = true` beserta turunannya, dicatat di `AuditLog`. Endpoint admin lain: `POST /api/admin/preview/start`, `GET /api/admin/preview/respondents`.

---

## 7. Aturan Bisnis (BR)

| ID    | Aturan                                                                                                                                                                                                                                                                                                                                                                                    |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BR-01 | Nilai jawaban selalu integer 1–6: Likert = skala, pilihan ganda = nomor opsi (A = 1 … F = 6, ≤ jumlah opsi soal). Lebih dari 6 opsi butuh migrasi baru.                                                                                                                                                                                                                                   |
| BR-02 | Responden hanya bisa masuk SHOPPING jika semua soal **aktif & berlaku** untuknya terjawab, termasuk isian teks untuk opsi "lain" yang dipilih (cek di server).                                                                                                                                                                                                                            |
| BR-03 | Total keranjang (harga barang + ongkir, v1.14) tidak boleh melebihi `Respondent.saldoAwal` dalam kondisi apa pun.                                                                                                                                                                                                                                                                         |
| BR-04 | Harga satuan = `hargaDiskon ?? hargaNormal` dari data server saat operasi dilakukan; pada checkout harga **dibekukan** ke `OrderItem`. v1.14: ongkir diambil dari snapshot katalog (`ongkir`, hilang = 0), ditagih **sekali per baris produk** berapa pun qty, dan dibekukan ke `OrderItem.ongkir`; `Order.totalBelanja` = harga barang + ongkir, `Order.totalOngkir` = bagian ongkirnya. |
| BR-05 | Satu respondent hanya punya **satu** order (unique `respondentId`).                                                                                                                                                                                                                                                                                                                       |
| BR-06 | Checkout membutuhkan ≥ 1 item.                                                                                                                                                                                                                                                                                                                                                            |
| BR-07 | Katalog responden tidak berubah setelah dibuat, meskipun admin mengubah produk. Harga di kartu yang tampil dibaca dari produk saat itu, tetapi untuk analisis, snapshot disimpan di `ProductDisplay.snapshot` dan `OrderItem`. Jika produk dinonaktifkan setelah dibuatkan katalog, produk tetap tampil untuk responden yang sudah punya katalog.                                         |
| BR-08 | Perubahan `Setting` hanya berlaku untuk responden yang **belum** memicu snapshot terkait (saldo: saat masuk SHOPPING; katalog: saat pertama kali membuka katalog).                                                                                                                                                                                                                        |
| BR-09 | _(Dihapus v1.7: tidak ada lagi gender produk maupun produk dominan. Sejak v1.18 yang kembali hanya jenis kelamin **responden**, sebagai data diri.)_                                                                                                                                                                                                                                      |
| BR-10 | `Kriteria_Dominan_Terbeli` / `Kategori_Dominan_Terbeli` = nilai dengan total qty terbanyak; seri → dipilih yang nilai belanjanya (Rp) lebih besar; seri lagi → urut alfabet.                                                                                                                                                                                                              |
| BR-11 | Uang disimpan sebagai integer Rupiah. Tidak ada float untuk uang.                                                                                                                                                                                                                                                                                                                         |
| BR-12 | Rating disimpan `Decimal(2,1)`. Jumlah terjual ditampilkan ringkas (`1,2rb+`, `15rb+`) hanya di UI; data asli disimpan integer.                                                                                                                                                                                                                                                           |

---

## 8. Model Data

### 8.1 Skema SQL (v1.9)

Skema awal ada di `backend/db/migrations/001_init.sql`; `002_registration_v2_catalog_uniform.sql` menghapus kolom gender/`gender_tag`/`is_dominant`, setting `catalog_size`/`dominant_ratio`, dan menambah `respondents.pendapatan` + `respondents.paylater` (TEXT dengan CHECK enam kode, NULL untuk data lama); `008_respondent_gender.sql` menambah kembali `respondents.gender` (TEXT dengan CHECK dua kode, NULL untuk data lama; v1.18); `003_respondent_device.sql` menambah `respondents.device_hash`; `004_question_types_sections.sql` menambah `questions.type` (`LIKERT`/`CHOICE`), `section`, `options` JSONB (2–6 teks), `other_option` (CHECK konsisten dengan jenis), `answers.other_text` VARCHAR(200), serta `settings.pagination_mode` dan `settings.questions_per_page`. Perubahan skema hanya lewat file migrasi bernomor baru; file lama tidak diedit.

| Model (nama domain)  | Tabel                   | Catatan                                                                                                                                                                  |
| -------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `AdminUser`          | `admin_users`           | email unik, `must_change_password`, `failed_login_count`, `locked_until`; v1.17: `is_active`, `session_version`, `created_by`, `last_login_at`                           |
| `AdminPasswordReset` | `admin_password_resets` | v1.17: `token_hash` (SHA-256, unik), `expires_at`, `used_at`                                                                                                             |
| `Setting`            | `settings`              | satu baris (`id = 1`), default §15.1                                                                                                                                     |
| `AuditLog`           | `audit_logs`            | `id` BIGINT identity, `detail` JSONB                                                                                                                                     |
| `Question`           | `questions`             | unik (`code`, `version`); urutan di kolom `sort_order` (domain: `order`); `type`, `section`, `options`, `other_option` (v1.9), `image_url`/`image_alt` (v1.10)           |
| `Respondent`         | `respondents`           | `id` UUID, `seq` identity (ID_Responden `R-00042`), `token_hash`/`resume_code` unik, `question_order` JSONB, `is_preview`, `pendapatan`, `paylater`, `closed_at` (v1.29) |
| `Answer`             | `answers`               | unik (`respondent_id`, `question_id`), `value` 1–6 (CHECK), `other_text` (isian opsi "lain")                                                                             |
| `Product`            | `products`              | `kode` unik (case-sensitive), `rating` NUMERIC(2,1), `harga_diskon < harga_normal` (CHECK), `ongkir >= 0` (v1.14)                                                        |
| `ProductDisplay`     | `product_displays`      | unik (`respondent_id`, `product_id`) dan (`respondent_id`, `position`), `snapshot` JSONB                                                                                 |
| `CartItem`           | `cart_items`            | unik (`respondent_id`, `product_id`), `add_seq`                                                                                                                          |
| `Order`              | `orders`                | `respondent_id` unik (BR-05), CHECK `sisa_saldo = saldo_awal - total_belanja`, `total_ongkir` ≤ `total_belanja` (v1.14)                                                  |
| `OrderItem`          | `order_items`           | snapshot harga, ongkir & atribut produk saat checkout                                                                                                                    |
| `BehaviorEvent`      | `behavior_events`       | `id` BIGINT identity, indeks (`respondent_id`, `server_ts`)                                                                                                              |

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

| Method & Path                         | Fungsi                                                | Catatan                                                                                                                                                                                                                                                                                               |
| ------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/respondents`               | Registrasi                                            | Body: `nama`, `tanggalLahir (YYYY-MM-DD)`, `gender`, `pendapatan`, `paylater` (strict; field lain ditolak). Respon: profil (`id`, `nama`, `usia`, `status`); set cookie `rid` (+ `sv_device` bila belum ada). 403 `SURVEY_CLOSED`. Rate limit 10/menit/perangkat + plafon per IP (env) |
| `GET /api/me`                         | Profil, status, `nextRoute`, progres                  | Dipakai guard halaman                                                                                                                                                                                                                                                                                 |
| `GET /api/survey/questions`           | Soal (urutan responden) + jawaban tersimpan + progres | Hanya status `SURVEYING`; mencatat `surveyStartedAt` pertama kali. Soal memuat `type`, `section`, `options`, `otherOption`; jawaban `{value, otherText}`; `pagination {mode, perPage}`                                                                                                                |
| `PUT /api/survey/answers/:questionId` | Simpan/ubah jawaban                                   | Body `{value:1..6, otherText?}`; idempoten; hanya `SURVEYING`. 400 `VALIDATION_ERROR` bila nilai > jumlah opsi atau `otherText` untuk opsi bukan "lain"                                                                                                                                               |
| `POST /api/survey/submit`             | Selesaikan survei                                     | 422 `INCOMPLETE_SURVEY` + `details.missingQuestionIds`; sukses → `SHOPPING`, set `saldoAwal`, hitung `attentionPassed`                                                                                                                                                                                |
| `GET /api/shop/catalog`               | Katalog responden                                     | Pertama kali: generate & simpan `ProductDisplay` (transaksi). Hanya `SHOPPING`                                                                                                                                                                                                                        |
| `GET /api/shop/cart`                  | Keranjang + ringkasan saldo                           |                                                                                                                                                                                                                                                                                                       |
| `PUT /api/shop/cart/items/:productId` | Set qty (0 = hapus)                                   | Body `{qty}`; 422 `INSUFFICIENT_BALANCE` / `QTY_EXCEEDS_LIMIT` / `PRODUCT_NOT_IN_CATALOG`                                                                                                                                                                                                             |
| `POST /api/shop/checkout`             | Checkout                                              | Idempoten; 422 `EMPTY_CART`                                                                                                                                                                                                                                                                           |
| `GET /api/shop/receipt`               | Struk                                                 | Hanya `COMPLETED`                                                                                                                                                                                                                                                                                     |
| `POST /api/events`                    | Kirim batch event perilaku                            | Body `{events:[{type, productId?, qty?, durationMs?, meta?, clientTs}]}`, maks 50 per batch, divalidasi enum; diabaikan diam-diam jika status tidak sesuai                                                                                                                                            |

### 9.2 Admin (`/api/admin/...`, wajib sesi admin)

| Path                                                                                       | Fungsi                                                                                         |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `POST auth/login`, `POST auth/logout`, `POST auth/change-password`                         | Autentikasi                                                                                    |
| `POST auth/forgot-password`, `POST auth/reset-password/verify`, `POST auth/reset-password` | Lupa password (v1.17, **tanpa sesi**; 400 `INVALID_TOKEN` untuk link tidak berlaku)            |
| `GET/POST admins`, `PATCH admins/:id`, `POST admins/:id/password`                          | Akses admin (v1.17): daftar, tambah, aktif/nonaktif, password sementara                        |
| `GET/PUT settings`                                                                         | Baca/ubah pengaturan (+ audit)                                                                 |
| `GET stats?days=14\|30`                                                                    | Statistik dashboard (+ `daily`, `funnel`, `quality`, v1.15)                                    |
| `GET stats/shopping`                                                                       | Ringkasan hasil belanja (v1.15); tidak lagi dipakai dashboard sejak v1.22                      |
| `POST respondents/close-unfinished`                                                        | Anggap selesai semua responden yang belum selesai (FR-A-14, audit; v1.29)                      |
| `POST respondents/delete`                                                                  | Hapus responden terpilih + turunannya (HAPUS + password, audit; v1.20)                         |
| `GET stats/profile`                                                                        | Kecenderungan belanja per kelompok untuk dashboard (v1.19)                                     |
| `GET/POST questions`, `PUT/DELETE questions/:id`, `POST questions/reorder`                 | CRUD soal + versi + reorder                                                                    |
| `POST/DELETE questions/:id/image`                                                          | Unggah/lepas gambar soal (v1.10, versi baru bila soal berjawaban)                              |
| `POST questions/images/preview`, `POST questions/images/commit`                            | Unggah gambar soal massal (v1.10), pola sama dengan foto produk massal                         |
| `GET/POST products`, `GET/PUT/DELETE products/:id`, `POST products/:id/photo`              | CRUD produk + foto                                                                             |
| `GET products/import/template`                                                             | Unduh template                                                                                 |
| `POST products/import/preview`                                                             | Unggah & validasi (tanpa simpan), kembalikan `importToken` sementara                           |
| `POST products/import/commit`                                                              | Body `{importToken, mode:"all"\|"validOnly"}`                                                  |
| `POST products/photos/preview`                                                             | Unggah foto massal & pratinjau pencocokan (tanpa simpan), kembalikan `importToken` sementara   |
| `POST products/photos/commit`                                                              | Body `{importToken, overwriteExisting:boolean}` (commit atomik tautan DB + cleanup file yatim) |
| `GET respondents`, `GET respondents/:id`                                                   | Daftar & detail                                                                                |
| `GET export?<filter FR-A-46>&format=xlsx\|csv&sheet=...`                                   | Ekspor 8 sheet / CSV satu sheet sesuai filter (v1.27)                                          |
| `GET export/respondents?<filter FR-A-46>&page&pageSize`                                    | Daftar responden yang cocok dengan filter (v1.27)                                              |
| `GET export/data-summary?<filter FR-A-46>`                                                 | Rangkuman sesuai filter, Excel 4 sheet dengan `Daftar_Responden` (v1.27)                       |
| `GET export/guide`                                                                         | Panduan kecenderungan, Excel 9 sheet tanpa data responden (v1.28)                              |
| `GET export/summary?gender&pendapatan&usia&groupBy&includeFlagged`                         | Ekspor rangkuman dashboard, Excel 3 sheet (v1.23)                                              |
| `GET respondents/:id/export`                                                               | Ekspor rangkuman satu responden, Excel 2 sheet (v1.23)                                         |
| `POST danger/purge-respondents`                                                            | Hapus data uji coba (konfirmasi + password)                                                    |

---

## 10. Algoritma Katalog (Seragam, Deterministik)

**Input:** `respondent.seed`, `Setting.randomizeCatalogOrder`, daftar produk aktif (`is_active = true`, belum dihapus).

1. **Isi:** setiap responden melihat **semua produk aktif**. Tidak ada pemilihan, kuota, maupun pembedaan antar-responden (keputusan pemilik v1.7).
2. **Urutan kanonik:** produk diurutkan menurut `kode` lalu `id` (perbandingan code unit, tidak bergantung locale) sehingga hasil tidak bergantung pada urutan baris dari database.
3. **Urutan tampil:** jika `randomizeCatalogOrder` aktif → urutan kanonik diacak dengan PRNG ber-seed responden (`mulberry32`), lalu diperbaiki agar dua varian satu `grup` **tidak** bersebelahan bila memungkinkan; jika tidak aktif → urutan kanonik.
4. **Persist:** simpan ke `ProductDisplay` (`position`, `snapshot`) dalam satu transaksi pada kunjungan pertama ke katalog. Pemanggilan berikutnya hanya membaca (BR-07, BR-08). Produk yang dibuat atau diaktifkan **setelah** katalog seorang responden dibekukan tidak masuk katalognya.
5. **Properti yang wajib terpenuhi (diuji unit):**
   - Seed sama + data produk sama ⇒ urutan identik, berapa pun urutan input.
   - Setiap produk aktif muncul **tepat sekali**; himpunan produk sama untuk semua responden.
   - Seed berbeda ⇒ urutan (umumnya) berbeda; mode non-acak ⇒ urut `kode` dan sama untuk semua seed.
   - Tidak ada dua varian satu grup bersebelahan bila susunan seperti itu mungkin.

---

## 11. Spesifikasi Ekspor Excel

File (v1.27): `Data Survei Lengkap - <filter> (DD-MM-YYYY HH.mm).xlsx`, CSV `<sheet> - <filter> (DD-MM-YYYY HH.mm).csv`, rangkuman menu Data & Ekspor `Rangkuman Survei - <filter> (DD-MM-YYYY HH.mm).xlsx`. `<filter>` = label pendek filter aktif dengan urutan tetap (status, tanggal daftar `Daftar 01-12 sd 14-12`, jenis kelamin, usia, pendapatan, PayLater, kecenderungan, `Tanpa data bermasalah`), paling banyak tiga lalu `+N filter`; tanpa filter `Semua Responden`. Rincian filter lengkap tertulis di dalam rangkuman. Rangkuman lain tetap: `Rangkuman Dashboard (DD-MM-YYYY HH.mm).xlsx` dan `Rangkuman <ID_Responden> - <nama> (DD-MM-YYYY).xlsx`. Waktu dalam WIB, format `YYYY-MM-DD HH:mm:ss`. Header baris 1 berwarna, dibekukan (freeze pane), dan di-autofilter; sel bergaris; kolom uang tetap angka integer dengan format tampilan Rupiah; lebar kolom mengikuti isi (maks. 60) dan teks panjang dibungkus. Rangkuman memakai judul berwarna dan siap cetak A4.

**Proteksi formula injection:** setiap sel string yang diawali `=`, `+`, `-`, `@`, tab, atau CR **wajib** diberi awalan `'` (atau ditulis sebagai string eksplisit) pada ekspor Excel maupun CSV.

| #   | Nama sheet            | Isi / kolom                                                                                                                                                                                                                                                                                                                                           |
| --- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `Data_Responden`      | `ID_Responden`, `Nama`, `Tanggal_Lahir`, `Usia`, `Jenis_Kelamin` (label teks; kosong untuk responden lama), `Pendapatan_Per_Bulan` (label rentang), `PayLater` (teks opsi), `Status`, `Waktu_Mulai`, `Waktu_Selesai_Survei`, `Waktu_Selesai`, `Durasi_Menit`, `Durasi_Survei_Menit`, `Durasi_Belanja_Menit`, `Lulus_Attention_Check`, `Flag_Duplikat` |
| 2   | `Jawaban_Survei`      | `ID_Responden`, `Soal_<kode>` per kode soal (Likert = angka 1–6 mentah, pilihan ganda = huruf A–F; kosong bila tidak dijawab) + `Soal_<kode>_Lain` setelah soal yang punya opsi "lain" (isian teks, aman formula injection). v1.9: dulu `Jawaban_Likert`                                                                                              |
| 3   | `Transaksi_Belanja`   | `ID_Responden`, `Saldo_Awal`, `Total_Belanja` (termasuk ongkir), `Total_Ongkir` (v1.14), `Sisa_Saldo`, `Jumlah_Item_Dibeli`, `Daftar_Produk_Dibeli` (format `Nama x qty; ...`), `Kategori_Dominan_Terbeli`, `Kriteria_Dominan_Terbeli`, `Jumlah_Notif_Saldo_Kurang`                                                                                   |
| 4   | `Detail_Item_Belanja` | Satu baris per item: `ID_Responden`, `Kode_Produk`, `Grup_Produk`, `Nama_Produk`, `Kategori`, `Kriteria`, `Harga_Normal`, `Harga_Final`, `Qty`, `Subtotal`, `Ongkir` (v1.14), `Urutan_Ditambah_Ke_Keranjang`                                                                                                                                          |
| 5   | `Log_Perilaku`        | `ID_Responden`, `Waktu`, `Tipe_Event`, `Kode_Produk`, `Qty`, `Durasi_Ms`, `Meta`                                                                                                                                                                                                                                                                      |
| 6   | `Katalog_Ditampilkan` | `ID_Responden`, `Posisi`, `Kode_Produk`, `Grup_Produk`, `Kriteria`, `Harga_Normal`, `Harga_Diskon`, `Ongkir` (v1.14), `Dilihat_Detail` (Ya/Tidak), `Dibeli` (Ya/Tidak)                                                                                                                                                                                |
| 7   | `Kamus_Soal`          | `Kode`, `Versi`, `Jenis`, `Bagian`, `Teks`, `Label_1..Label_6`, `Reverse_Coded`, `Attention_Check`, `Nilai_Diharapkan`, `Aktif`, `Opsi_A..Opsi_F`, `Opsi_Lain`, `Gambar`, `Gambar_Alt` (v1.10)                                                                                                                                                        |
| 8   | `Kamus_Produk`        | `Kode_Produk`, `Grup`, `Nama`, `Kategori`, `Kriteria`, `Harga_Normal`, `Harga_Diskon`, `Rating`, `Jumlah_Terjual`, `Ongkir` (v1.14), `Aktif`                                                                                                                                                                                                          |

`ID_Responden` = `"R-" + seq` dengan padding 5 digit (mis. `R-00042`). Ekspor harus memakai _streaming/batch_ agar aman untuk ≥ 5.000 responden.

---

## 12. Spesifikasi UI/UX

### 12.1 Prinsip

- **Mobile-first** (target utama layar 360–430 px), lalu tablet/desktop. Semua area sentuh ≥ 44 px.
- Bahasa santai-sopan, singkat. Tidak ada jargon.
- **Halaman responden memakai tema "Stempel"** (v1.30): latar navy, kertas putih dengan garis navy tegas, sudut siku, aksen emas, font Plus Jakarta Sans, warna semantik untuk sukses/peringatan/bahaya. Satu tampilan tetap, tanpa mode gelap. Stempel: "SAH" per kolom data diri yang terisi, "Data diri lengkap" setelah mendaftar, "BERES" satu kali di tengah survei (dihitung dari jumlah halaman aktif, tidak diputar ulang saat kembali), "TUNTAS" setelah survei terkirim, "LUNAS" di struk. Stempel hanya hiasan: tidak menahan penyimpanan jawaban, bisa dilewati, dan diam saat `prefers-reduced-motion`.
- **Halaman admin (`/admin/**`) memakai tema "kertas & tinta"** (v1.13, menggantikan RetroWave v1.4): mode **terang (default) dan gelap**, diganti lewat tombol di header admin, tersimpan di cookie `admin_theme` (tanpa cookie: ikut pengaturan OS). Latar kertas hangat, sidebar tinta gelap, satu aksen hijau-teal tua, font Plus Jakarta Sans, panel datar tanpa glow/gradien. Header admin memuat tombol tema dan tombol **Keluar**. Kedua mode lolos WCAG 2.1 AA (dicek otomatis oleh `e2e/theme.spec.js` @360/@1280). Tema admin tidak boleh bocor ke halaman responden agar tampilan tidak membiaskan perilaku belanja.
- Animasi halus (150–300 ms), dihormati `prefers-reduced-motion`. Pengecualian (v1.31): animasi pembuka beranda ±2,25 detik, hanya sekali per tab di `/`, bisa dilewati dengan ketukan atau Escape, dan tidak dirender saat `prefers-reduced-motion`.
- Aksesibilitas WCAG 2.1 AA: kontras, fokus terlihat, label form, `aria-live` untuk toast & saldo, urutan tab logis. Dipindai otomatis dengan axe-core di e2e (360 & 1280 px) (v1.11).

### 12.2 Halaman responden

| Rute        | Konten                                                                                                                                               |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`         | Landing: judul, deskripsi singkat estimasi waktu (mis. "±10 menit"), tombol "Mulai"                                  |
| `/mulai`    | Form data diri (kartu tunggal: nama, tanggal lahir, tiga dropdown: jenis kelamin, pendapatan & PayLater)                                             |
| `/petunjuk` | Petunjuk pengisian (3 paragraf), tombol Lanjut ke survei; status REGISTERED/SURVEYING                                                                |
| `/simulasi` | Pengantar simulasi belanja dengan saldo awal responden, tombol Mulai belanja; status SHOPPING                                                        |
| `/survei`   | Per halaman (tanpa judul bagian): kartu Likert/pilihan ganda (gambar opsional), isian "lain", sticky progress, Kembali/Lanjut, indikator "Tersimpan" |
| `/belanja`  | Header dompet sticky, grid katalog, quick view modal, keranjang, dialog konfirmasi                                                                   |
| `/selesai`  | Struk + ucapan terima kasih                                                                                                                          |
| `/ditutup`  | Survei ditutup                                                                                                                                       |

Guard: akses rute yang tidak sesuai status → redirect ke `nextRoute` dari `/api/me`.

### 12.3 Halaman admin

`/admin/login`, `/admin` (dashboard), `/admin/pengaturan`, `/admin/soal`, `/admin/produk` (+ `/impor`), `/admin/responden` (+ detail), `/admin/akun` (ganti password), `/admin/akun/akses` (akses admin, v1.17), `/admin/lupa-password` dan `/admin/reset-password` (tanpa sesi, v1.17). Layout sidebar, tabel dengan shadcn `DataTable`, dialog konfirmasi untuk aksi destruktif, toast sukses/gagal.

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
4. Rate limiting: registrasi, login admin, ekspor (maks 5/menit), impor. Endpoint responden dibatasi **berlapis**: ketat per perangkat/sesi, plus plafon per IP yang longgar dan dapat diatur env, karena banyak responden bisa berbagi satu IP (NAT kantor). Endpoint tulis responden (autosave, submit, keranjang, checkout) dibatasi 300/menit per responden (v1.11).
5. Header keamanan: CSP ketat, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options/ frame-ancestors`, HSTS (produksi).
6. Upload: cek magic bytes, batas ukuran, nama acak, tidak mengeksekusi/menyajikan tipe selain gambar.
7. Impor Excel: batas ukuran/baris, tanpa mengeksekusi makro/formula; nilai sel dibaca sebagai teks/angka.
8. Ekspor: proteksi formula injection (§11).
9. Log server tidak boleh memuat nama/tanggal lahir responden; gunakan `ID_Responden`.
10. `.env` tidak boleh di-commit; sediakan `.env.example`.
11. Seluruh perhitungan uang di server memakai integer.

### 13.2 Performa

- LCP halaman responden < 2,5 dtk pada jaringan 4G (gambar produk/soal lazy-load, ukuran responsif, aset build di-cache permanen).
- Endpoint publik p95 < 300 ms pada beban 50 responden bersamaan; target R11: 500 responden bersamaan dari **satu IP**, p95 < 500 ms, tanpa 5xx, diverifikasi dengan `pnpm loadtest` (v1.11).
- Pool PostgreSQL dapat diatur (`PG_POOL_MAX`, bawaan 20) dengan batas tunggu koneksi 10 dtk (gagal cepat, bukan menggantung).
- Gambar `/uploads` di-cache browser permanen (`Cache-Control: public, max-age=31536000, immutable`); nama file acak dan tidak pernah ditimpa.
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
├─ docker-compose.yml  package.json  pnpm-workspace.yaml  eslint.config.js
├─ e2e/                         # Playwright
├─ shared/src/                  # validators/ (Zod), constants, error-codes, money, format, age
├─ backend/
│  ├─ .env.example
│  ├─ db/  migrations/*.sql  migrate.js  reset.js  seed.js  seed-demo.js
│  ├─ uploads/                  # git-ignored
│  └─ src/  app.js  server.js  config/  db/  repositories/  middleware/  routes/
│           controllers/  services/  lib/  tests/
└─ frontend/
   ├─ .env.example
   ├─ public/placeholder-product.svg
   └─ src/  router/  api/  stores/  composables/  lib/  styles/  components/  layouts/  pages/
```

Lapisan backend: `route → middleware → controller → service → repository → PostgreSQL`. `backend` dan `frontend` tidak saling mengimpor; kode bersama hanya lewat `@survei/shared`.

Tiap aplikasi membaca file env-nya sendiri (`backend/.env`, `frontend/.env`); tidak ada `.env` di akar repo. `frontend/.env.example` hanya berisi `VITE_BACKEND_URL` (alamat proxy dev, bawaan `http://localhost:3000`) dan `DEV_HOST` (`0.0.0.0` = buka Vite ke jaringan lokal).

`backend/.env.example`:

```
DATABASE_URL="postgresql://survei:survei@localhost:5432/survei_v2"
DATABASE_URL_TEST="postgresql://survei:survei@localhost:5432/survei_v2_test"
SESSION_SECRET="ganti-dengan-string-acak-minimal-32-karakter"
HASH_SALT="ganti-dengan-string-acak-minimal-16-karakter"   # wajib (v1.11)
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="ganti-saat-seed-minimal-10-karakter"
APP_URL="http://localhost:5173"
# APP_EXTRA_ORIGINS="http://192.168.1.10:5173"   # origin tambahan (dipisah koma)
PORT=3000
UPLOAD_DIR="backend/uploads"
TRUST_PROXY=false
# PG_POOL_MAX=20
# RATE_LIMIT_REGISTER_PER_IP=300
# RATE_LIMIT_EVENTS_PER_IP=5000
# SMTP_HOST="smtp.gmail.com"                    # v1.17: email lupa password admin
# SMTP_PORT=587
# SMTP_SECURE=false
# SMTP_USER="akun@gmail.com"
# SMTP_PASS="app-password"
# MAIL_FROM="Survei Konsumen <akun@gmail.com>"
```

Skrip root wajib: `dev`, `dev:lan`, `build`, `start`, `lint`, `test`, `test:e2e`, `format`, `db:up`, `db:migrate`, `db:reset`, `db:seed`, `db:seed:demo`, `loadtest`.

---

## 15. Data Dummy (Seed)

> Dipakai sementara untuk percobaan. Seed **idempoten** (upsert) sehingga aman dijalankan ulang. Foto = placeholder.

### 15.1 Setting awal

`saldoAwal 500000`, `maxQtyPerProduct 5`, `surveyOpen true`, `randomizeQuestionOrder false`, `randomizeCatalogOrder true`, `paginationMode SECTION`, `questionsPerPage 10`, `autoCloseDays 2`.

### 15.2 Soal seed: instrumen 60 soal (v1.9)

Seed memakai instrumen asli (Draf Kuesioner Perilaku Belanja Online): 60 soal, 40 Likert (label 1–6 sesuai petunjuk instrumen) dan 20 pilihan ganda (opsi F = "lain"), dalam 6 bagian A–F, kode `V01_1` … `V20_3`, urutan 1–60. Daftar lengkap dan teks persisnya ada di `docs/instrumen/kuesioner-60.md`; `docs/instrumen/kuesioner-60.xlsx` berformat template impor untuk database yang sudah berisi soal lain. Keduanya dibangkitkan dari `backend/db/lib/instrument-60.js` (`pnpm instrumen:docs`). Instrumen tidak memuat attention check, sehingga `attentionPassed` bernilai kosong kecuali admin menambahkannya.

Catatan metodologis instrumen: analisis pilihan ganda dan Likert dipisahkan (jangan dijumlahkan menjadi satu skor). Penyaringan responden tanpa pengalaman live shopping belum diputuskan (lihat §20).

#### 15.2.1 Soal uji integrasi (bukan seed; v1.0–v1.8)

Tes integrasi mekanika survei memakai 10 soal Likert berikut (`backend/src/tests/helpers/question-fixtures.js`).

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

Produk dummy lama (fashion/parfum) dipertahankan sebagai contoh; kolom _Gender_ di tabel ini historis dan **tidak** lagi disimpan (v1.7). Produk penelitian sebenarnya (komponen motor) diimpor admin lewat Excel. Harga dalam Rupiah. Kolom _Diskon_ kosong = tidak ada diskon. Rating 1 desimal.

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

- Login/logout, middleware, lockout, rate limit, ganti password, layout admin, halaman dashboard (statistik dasar), halaman Pengaturan (+ AuditLog).
- **DoD:** Tanpa sesi → 401/redirect; 5 login gagal mengunci akun; perubahan setting tersimpan dan tercatat di audit.

### M3 — Alur Responden: Registrasi & Sesi

- Landing, form data diri (validasi, draft `localStorage`, fokus ke field kosong), `POST /api/respondents`, cookie sesi, `GET /api/me`, guard rute, halaman `/ditutup`.
- **DoD:** Field kosong tidak mengirim & menandai field; usia benar (uji unit termasuk ulang tahun di hari ini/besok); sesi di browser yang sama memulihkan tahap terakhir; survei ditutup → registrasi ditolak.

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

| Tingkat                          | Cakupan wajib                                                                                                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit (Vitest)                    | `age.ts`, `money.ts`, PRNG & algoritma katalog, penghitung dominan (BR-10), validator Zod, parser/validator impor, formula-injection escaper                                         |
| Integrasi API (Vitest + DB test) | Guard status, registrasi, autosave, submit tidak lengkap, saldo & kuantitas, checkout idempoten, konkurensi keranjang, 401 admin, rate limit                                         |
| E2E (Playwright)                 | Jalur bahagia penuh (viewport mobile & desktop), refresh di tiap tahap, buka lagi link di browser yang sama, sesi kedaluwarsa, soal terlewat, saldo kurang, ekspor admin (unduh & verifikasi sheet), impor dengan error |

### 17.2 Checklist Penerimaan

- [ ] Registrasi menolak field kosong/invalid dan menandai field; draft bertahan saat refresh.
- [ ] Usia terhitung benar dan tersimpan.
- [ ] Jawaban Likert tersimpan otomatis per soal; refresh tidak menghilangkannya.
- [ ] Submit dengan soal kosong membatalkan navigasi, menampilkan notifikasi, dan menggulir ke soal kosong pertama.
- [ ] Setiap responden melihat semua produk aktif tepat sekali; urutan per responden deterministik (seed) dan tetap setelah refresh.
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

| Risiko                                                      | Dampak                  | Mitigasi                                                       |
| ----------------------------------------------------------- | ----------------------- | -------------------------------------------------------------- |
| Responden menutup tab di tengah jalan                       | Data hilang             | Autosave server, sesi 12 jam di browser, keranjang di server              |
| Manipulasi saldo/harga dari client                          | Data tidak valid        | Validasi & hitung harga di server, transaksi + penguncian      |
| Admin mengubah soal/produk di tengah pengumpulan data       | Data tidak konsisten    | Versi soal, snapshot, soft delete, tombol tutup survei         |
| Bias posisi produk di katalog                               | Hasil analisis bias     | Randomisasi seed, simpan posisi, tidak ada sorting             |
| Responden asal-asalan mengisi                               | Data berkualitas rendah | Attention check, durasi per tahap, flag duplikat               |
| File impor/ekspor berbahaya (formula injection, file palsu) | Keamanan pengguna Excel | Escape sel, validasi tipe/ukuran, parsing aman                 |
| Pengisian ganda oleh orang yang sama                        | Data ganda              | Flag `dupFlag` per perangkat (tidak memblokir), tinjauan admin |
| Beban saat pengumpulan massal                               | Lambat/gagal            | Indeks DB, batching event, pagination, rate limit              |

---

## 20. Backlog (Ditunda)

1. Halaman persetujuan responden (_informed consent_) dan ekspor teranonimisasi (hanya `ID_Responden`).
2. Pencarian/kurasi soal & produk asli menggantikan data dummy; **Fase 0** finalisasi instrumen + pilot 5–10 orang.
3. Mode satu-soal-per-layar (gaya Typeform) sebagai opsi tampilan survei.
4. Mode gelap, multi-bahasa.
5. Admin dengan peran berbeda (beberapa admin setara sudah ada sejak v1.17), beberapa survei/periode paralel, A/B test katalog.
6. Penyimpanan gambar S3/Cloud, unduh gambar otomatis dari `foto_url`.
7. ~~Dashboard analitik di dalam aplikasi~~ (dikerjakan v1.15, §6.2). Lanjutan yang masih ditunda: filter per tanggal/segmen dan uji statistik di dalam aplikasi.
8. Unggah foto produk massal via **ZIP** (ditunda; butuh pengamanan zip-bomb/path traversal, batas ukuran terkompresi/terekstrak, dan validasi isi sebelum ekstrak).
9. Penyaringan atau alur khusus untuk responden tanpa pengalaman live shopping (catatan metodologis instrumen v1.9; menunggu keputusan pemilik).

---

## Lampiran A — Diagram Alur Tingkat Tinggi

```mermaid
flowchart TD
    A([Mulai]) --> B[Isi data diri: nama, tgl lahir, jenis kelamin, pendapatan, PayLater]
    B --> C{Data lengkap & valid?}
    C -- Belum --> B
    C -- Ya --> D[Buat sesi]
    D --> E[Survei Likert 1-6 + autosave]
    E --> F{Semua soal terisi?}
    F -- Belum --> E
    F -- Ya --> H[Katalog: semua produk aktif, urutan ber-seed per responden]
    H --> J[Simulasi belanja: keranjang + saldo dummy]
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
