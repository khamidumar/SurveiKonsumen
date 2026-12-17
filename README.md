# Survei Konsumen: Simulasi Belanja Marketplace

Web app penelitian perilaku belanja: responden mengisi data diri, menjawab kuesioner (Likert 1–6 dan pilihan ganda), lalu berbelanja di katalog simulasi dengan saldo dummy. Admin mengelola soal, produk, pengaturan, dan mengekspor data ke Excel (8 sheet).

- Kebutuhan produk: [`PRD.md`](PRD.md)
- Aturan kerja (termasuk untuk AI agent): [`AGENTS.md`](AGENTS.md)
- Keputusan teknis: [`docs/DECISIONS.md`](docs/DECISIONS.md)
- Instrumen 60 soal: [`docs/instrumen/kuesioner-60.md`](docs/instrumen/kuesioner-60.md)

Stack: Node 22+ (ES Modules, tanpa TypeScript), pnpm workspace (`backend/`, `frontend/`, `shared/`), Express 5, PostgreSQL 16+ (`pg`, tanpa ORM), Vue 3 + Vite, Tailwind, Vitest, Playwright.

## Menyiapkan lingkungan pengembangan

1. Pasang Node 22+, pnpm, dan PostgreSQL 16+ (atau `pnpm db:up` untuk PostgreSQL di Docker).
2. Buat dua database kosong: `survei_v2` (dev) dan `survei_v2_test` (tes).
3. Salin `backend/.env.example` menjadi `backend/.env`, lalu isi `SESSION_SECRET`, `HASH_SALT`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` dengan nilai Anda sendiri. Jangan commit `.env`. `frontend/.env` (contoh: `frontend/.env.example`) hanya perlu bila `PORT` backend bukan 3000.
4. Jalankan:

   ```bash
   pnpm install
   pnpm db:migrate
   pnpm db:seed        # admin awal, pengaturan, 60 soal instrumen, produk contoh (idempoten)
   pnpm dev            # API di :3000, aplikasi di http://localhost:5173
   ```

Admin ada di `http://localhost:5173/admin`. Login pertama memakai `ADMIN_EMAIL`/`ADMIN_PASSWORD`, Ganti password awal itu lewat menu profil (disarankan, tidak dipaksakan).

### Admin lain dan lupa password

- Tambah akun admin di menu **Akun → Akses admin**: isi email (boleh alamat apa saja) dan password sementara. Semua admin punya hak yang sama, termasuk menonaktifkan admin lain. Akun tidak dihapus, hanya dinonaktifkan.
- Tautan **Lupa password?** di halaman login mengirim link sekali pakai (berlaku 30 menit) ke email akun. Ini hanya berguna kalau emailnya asli. Untuk akun beremail palsu, minta admin lain memakai **Atur password sementara**.
- Pengiriman email butuh SMTP di `backend/.env` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`; contoh Gmail ada di `backend/.env.example`). Selama SMTP kosong di mesin dev, link reset dicetak ke log server.

## Perintah

| Tujuan                                           | Perintah                |
| ------------------------------------------------ | ----------------------- |
| Dev server                                       | `pnpm dev`              |
| Dev server yang bisa dibuka dari HP (Wi-Fi sama) | `pnpm dev:lan`          |
| Migrasi database                                 | `pnpm db:migrate`       |
| Data awal (idempoten)                            | `pnpm db:seed`          |
| Data demo (13 responden `[DEMO]`)                | `pnpm db:seed:demo`     |
| Reset database dev/tes saja                      | `pnpm db:reset`         |
| Lint                                             | `pnpm lint`             |
| Tes unit & integrasi                             | `pnpm test`             |
| Tes end-to-end (Playwright, 360 & 1280 px)       | `pnpm test:e2e`         |
| Buat varian WebP untuk foto unggahan lama        | `pnpm uploads:optimize` |
| Uji beban lokal (500 responden dari satu IP)     | `pnpm loadtest`         |
| Bangun ulang dokumen instrumen 60 soal           | `pnpm instrumen:docs`   |
| Build produksi                                   | `pnpm build`            |
| Jalankan produksi                                | `pnpm start`            |

Sebelum menyatakan pekerjaan selesai: `pnpm lint && pnpm test && pnpm test:e2e` harus hijau.

## Mencoba dari HP

1. Cari IP laptop di Wi-Fi (Windows: `ipconfig`, baris IPv4 adaptor Wi-Fi), misalnya `192.168.1.10`.
2. Di `backend/.env`, isi `APP_EXTRA_ORIGINS="http://192.168.1.10:5173"` (persis seperti alamat di browser HP).
3. Jalankan `pnpm dev:lan`, lalu buka `http://192.168.1.10:5173` di HP.
4. Bila HP tidak bisa terhubung: pastikan profil Wi-Fi Windows bertipe _Private_ dan Node.js diizinkan di Windows Firewall. IP dari DHCP bisa berubah; perbarui `APP_EXTRA_ORIGINS` bila berubah.

## Auto-refresh admin (SSE)

Halaman `/admin` memperbarui data sendiri lewat aliran `GET /api/admin/stream` (kecuali Pengaturan), paling banyak sekali tiap 10 detik. Server harus satu proses. Di belakang Nginx tidak perlu pengaturan khusus: server mengirim `X-Accel-Buffering: no` dan detak tiap 25 detik (di bawah `proxy_read_timeout` bawaan 60 detik).

Tanpa HTTP/2 (dev atau akses LAN), browser membatasi 6 koneksi per alamat, jadi jangan membuka 6 tab admin sekaligus.

## Uji beban

`pnpm loadtest` menyalakan server sendiri dengan database **tes**, mendaftarkan 500 responden dari satu IP (seperti satu kantor di balik NAT), lalu mensimulasikan mereka mengisi survei bersamaan. Lulus bila p95 < 500 ms, tanpa 5xx, tanpa galat jaringan. Responden uji dihapus di akhir. Opsi dan model beban dijelaskan di kepala [`scripts/loadtest.js`](scripts/loadtest.js) dan di `docs/DECISIONS.md` (Langkah 6).

## Backup data

Data penelitian ada di PostgreSQL; foto produk dan gambar soal ada di `UPLOAD_DIR`. Cadangkan keduanya:

```bash
pg_dump --format=custom --file=survei_v2-$(date +%F).dump "$DATABASE_URL"
# pulihkan ke database kosong:
pg_restore --no-owner --dbname="$DATABASE_URL" survei_v2-2026-12-08.dump
```

Jangan commit file dump; isinya data responden.
