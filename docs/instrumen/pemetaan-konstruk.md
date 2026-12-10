# Pemetaan 60 soal ke kecenderungan belanja (DRAF untuk ditinjau peneliti)

Status: **DRAF interpretasi**, versi konfigurasi 2 (2026-12-10: 13 butir Likert diperumum untuk belanja online; V07_1 dipindah ke V06, lihat catatan di bawah tabel variabel). Sumber kebenaran kode: `shared/src/profile/config.js` (tes `backend/src/tests/unit/profile-config.test.js` menjaga kecocokannya dengan `instrument-60.js`).

Yang berasal dari jurnal rujukan hanya **struktur konstruk** (variabel, butir per konstruk, ambang mutu α ≥ 0,7). Pemetaan variabel ke enam kecenderungan, tabel pilihan ke tag, ambang tingkat (sepertiga skala), dan selisih "campuran" (5 poin) adalah **interpretasi pengembang**, bukan angka baku jurnal. Ubah di konfigurasi, naikkan `PROFILE_CONFIG_VERSION`, dan perbarui dokumen ini.

## Rumus

1. Skor variabel (0-100) = (rata-rata butir Likert − 1) / 5 × 100, dibulatkan 1 desimal. Tidak ada butir berarah terbalik pada instrumen ini.
2. Skor kecenderungan = rata-rata skor variabel penyusunnya. Kosong bila kurang dari separuh variabel penyusun punya data.
3. Tingkat: Rendah < 33.3, Sedang 33.3 sampai < 66.7, Tinggi ≥ 66.7.
4. Tipe utama = skor tertinggi. Bila selisih ke peringkat 2 kurang dari 5 poin: "Campuran". Seri: pola pilihan terbanyak, lalu urutan H, K, S, I, W, P.
5. Pola pilihan: 10 soal pilihan ganda "gaya keputusan" ber-tag (tabel di bawah). Opsi F ("lain") tidak ber-tag. Konsisten bila tag terbanyak sama dengan tipe utama.
6. Kelompok usia: <20, 20-24, 25-29, 30-39, 40+.

## Enam kecenderungan

| Kode | Nama                           | Variabel penyusun | Arti skor tinggi                                                 |
| ---- | ------------------------------ | ----------------- | ---------------------------------------------------------------- |
| H    | Pemburu harga                  | V14, V15          | Membandingkan harga lintas toko dan peka terhadap selisih harga. |
| K    | Pencari kualitas dan kebutuhan | V02, V04          | Menimbang mutu produk dan kecocokan dengan kebutuhan.            |
| S    | Pengikut ulasan dan informasi  | V06               | Mengandalkan ulasan dan pendapat orang lain.                     |
| I    | Pembeli impulsif               | V03, V05          | Mudah terdorong membeli karena stok terbatas atau godaan sesaat. |
| W    | Pembeli waspada                | V13, V16          | Berhati-hati terhadap risiko dan sering menahan pembayaran.      |
| P    | Pembeli percaya dan praktis    | V10, V11, V17     | Percaya pada penjual dan platform, memilih yang praktis.         |

## Variabel dan soalnya

| Variabel | Konstruk                                        | Soal skala          | Soal pilihan | Peran pilihan      |
| -------- | ----------------------------------------------- | ------------------- | ------------ | ------------------ |
| V01      | Persepsi nilai harga produk                     | V01_2, V01_3        | V01_1        | tag gaya keputusan |
| V02      | Persepsi kualitas produk                        | V02_2, V02_3        | V02_1        | tag gaya keputusan |
| V03      | Kelangkaan stok                                 | V03_1, V03_3        | V03_2        | tag gaya keputusan |
| V04      | Kebutuhan dan relevansi produk                  | V04_2, V04_3        | V04_1        | tag gaya keputusan |
| V05      | Dorongan membeli impulsif                       | V05_1, V05_2        | V05_3        | tag gaya keputusan |
| V06      | Informasi dan pendapat orang lain               | V06_1, V06_2, V07_1 | V06_3        | tag gaya keputusan |
| V07      | Interaktivitas pembawa siaran                   | V07_3               | V07_2        | prioritas          |
| V08      | Visualisasi produk                              | V08_2, V08_3        | V08_1        | prioritas          |
| V09      | Hiburan belanja online                          | V09_2, V09_3        | V09_1        | prioritas          |
| V10      | Kepercayaan kognitif                            | V10_2, V10_3        | V10_1        | prioritas          |
| V11      | Kepercayaan afektif                             | V11_1, V11_3        | V11_2        | prioritas          |
| V12      | Bertahan menonton siaran                        | V12_1, V12_3        | V12_2        | prioritas          |
| V13      | Pengabaian keranjang                            | V13_1, V13_3        | V13_2        | tag gaya keputusan |
| V14      | Perbandingan harga lintas platform              | V14_2, V14_3        | V14_1        | tag gaya keputusan |
| V15      | Sensitivitas harga                              | V15_1, V15_3        | V15_2        | tag gaya keputusan |
| V16      | Persepsi risiko belanja online dan media sosial | V16_1, V16_2        | V16_3        | tag gaya keputusan |
| V17      | Kepercayaan pada marketplace                    | V17_1, V17_3        | V17_2        | prioritas          |
| V18      | Pengalaman pelanggan                            | V18_1, V18_3        | V18_2        | prioritas          |
| V19      | Kepuasan                                        | V19_1, V19_2        | V19_3        | prioritas          |
| V20      | Loyalitas dan niat beli ulang                   | V20_1, V20_3        | V20_2        | prioritas          |

## Tabel pilihan ke tag

Tag: H harga, K kualitas/kebutuhan, S ulasan/sosial, I impulsif, W waspada/verifikasi/menunda, P percaya/praktis.

| Soal                                                               | Opsi A-E (tag)                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| V01_1 Ketika menilai apakah harga suatu produk di toko online ter… | A H: Membandingkan harga produk sejenis di beberapa toko<br>B K: Memeriksa spesifikasi dan kualitas yang ditawarkan<br>C H: Menyesuaikan harga dengan anggaran pribadi<br>D S: Melihat penilaian dan pengalaman pembeli lain<br>E K: Mempertimbangkan manfaat produk dibandingkan harganya |
| V02_1 Saat memilih produk secara online, apa yang paling membantu… | A K: Deskripsi fungsi dan kegunaan produk<br>B K: Spesifikasi atau ukuran produk<br>C S: Ulasan pembeli yang sudah menggunakan produk<br>D K: Foto atau video penggunaan produk<br>E S: Saran orang yang saya percaya                                                                      |
| V14_1 Setelah menemukan produk menarik melalui media sosial, tind… | A I: Langsung membeli melalui tautan yang tersedia<br>B H: Mencari produk serupa di marketplace untuk membandingkan harga<br>C S: Memeriksa ulasan produk di platform lain<br>D W: Memeriksa reputasi penjual lebih dahulu<br>E W: Menyimpan produk untuk dipertimbangkan nanti            |
| V15_2 Jika dua toko online menjual produk sejenis dengan selisih … | A H: Memilih toko dengan total biaya paling rendah<br>B S: Memilih toko dengan ulasan dan reputasi lebih baik<br>C P: Memilih toko dengan pengiriman lebih cepat<br>D P: Memilih toko yang pernah saya gunakan<br>E W: Menunda pembelian untuk mencari alternatif                          |
| V04_1 Ketika menerima rekomendasi produk saat berbelanja online, … | A K: Mencocokkan dengan kebutuhan yang sudah direncanakan<br>B K: Menilai kegunaan produk dalam aktivitas sehari-hari<br>C W: Memeriksa apakah sudah memiliki produk serupa<br>D H: Mempertimbangkan harga dan dana yang tersedia<br>E I: Mengikuti rekomendasi karena terlihat menarik    |
| V03_2 Saat melihat keterangan stok terbatas pada produk yang Anda… | A I: Segera membeli agar tidak kehabisan<br>B W: Memeriksa apakah informasi stok dapat dipercaya<br>C H: Membandingkan dengan produk atau toko lain<br>D K: Memastikan kembali apakah produk benar-benar dibutuhkan<br>E W: Menyimpan produk dan memutuskan nanti                          |
| V05_3 Apa yang paling mungkin Anda lakukan ketika tertarik pada p… | A I: Langsung membelinya<br>B W: Memasukkan ke keranjang tetapi belum membayar<br>C W: Menyimpan produk ke daftar keinginan<br>D H: Membandingkan produk dan harga terlebih dahulu<br>E K: Mengabaikannya agar tetap sesuai rencana belanja                                                |
| V06_3 Jika informasi suatu produk belum jelas, langkah apa yang b… | A P: Mengajukan pertanyaan kepada penjual atau pembawa siaran<br>B K: Membaca deskripsi dan tanya jawab yang tersedia<br>C S: Mencari ulasan dari pembeli lain<br>D W: Mencari informasi di situs atau platform lain<br>E W: Menunda pembelian sampai informasinya jelas                   |
| V13_2 Apa alasan yang paling sering membuat Anda memasukkan produ… | A H: Masih membandingkan harga atau produk<br>B H: Menunggu promo atau gratis ongkir<br>C H: Total biaya melebihi anggaran<br>D W: Masih ragu terhadap kualitas atau penjual<br>E K: Belum benar-benar membutuhkan produk tersebut                                                         |
| V16_3 Apa langkah utama Anda untuk mengurangi risiko penipuan saa… | A W: Memeriksa identitas dan rekam jejak penjual<br>B S: Membaca ulasan pembeli terdahulu<br>C W: Menggunakan metode pembayaran dengan perlindungan pembeli<br>D W: Memastikan detail produk dan kebijakan pengembalian<br>E P: Memilih bertransaksi melalui marketplace tepercaya         |

## Soal prioritas (tanpa tag)

V07_2, V08_1, V09_1, V12_2, V10_1, V11_2, V17_2, V18_2, V19_3, V20_2. Ditampilkan di detail responden sebagai prioritas yang dipilih; tidak menentukan tipe.

## Batas yang perlu diketahui

- **V07_1 dipindah ke V06 (versi 2).** Teks barunya, "Saya merasa lebih yakin membeli produk setelah melihat pengalaman pembeli lain", mengukur bukti sosial. Itu setara dengan konstruk umpan balik informasi pada Gong (2023), bukan interaktivitas pembawa siaran (Chang 2024). Kode soal tetap `V07_1` agar jawaban dan versi lama tetap utuh. Akibatnya V06 punya 3 soal skala, V07 tinggal 1 (`V07_3`) sehingga skornya tidak punya konsistensi internal. V07 hanya skor tambahan, tidak menentukan tipe. Pemindahan ini tafsiran pengembang, bukan temuan jurnal.
- **Revisi tahap 2 (2026-12-10, 20 soal skala nomor 27-60)** diperumum untuk belanja online atau siaran langsung belanja online. Pergeseran makna yang dicatat: V09_2 (kini hiburan saat melihat-lihat produk di marketplace, tidak lagi khusus siaran), V16_1 (kini risiko produk berbeda dari foto atau video penjual pada belanja online umum, tetap risiko sehingga tetap di kecenderungan W), V20_3 (kini memilih toko yang sudah dipercaya daripada mencoba toko baru, tetap loyalitas), dan V11_1 (kini membantu merasa yakin memilih, tetap dukungan pembawa acara). Tidak ada soal yang dipindah variabel dan bobot tidak berubah, jadi versi konfigurasi tetap 2. Hanya label V09 dan V16 yang diubah.
- Sebelas soal skala lain (V01_2, V01_3, V02_2, V02_3, V03_1, V03_3, V04_2, V04_3, V05_1, V05_2, V06_1) dan V12_1 diperumum dari "produk ini / siaran ini" menjadi kebiasaan belanja online secara umum. Maknanya sama, pemetaan tidak berubah.
- Tiap variabel umumnya hanya punya 2 soal skala, jadi reliabilitas rendah wajar. Dashboard menampilkan Cronbach α per kecenderungan (mulai 30 responden, ambang 0.7).
- Soal berbentuk skenario, jadi skor mencerminkan sikap yang dilaporkan sendiri, bukan perilaku sungguhan. Belanja simulasi disandingkan apa adanya, tanpa label cocok atau tidak.
- Persen pada kelompok kecil (n < 5) diberi label "sampel kecil".
- Respons bermasalah (duplikat, gagal cek perhatian, terlalu cepat) dikecualikan secara default; dapat disertakan lewat saklar.
