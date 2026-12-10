# Instrumen kuesioner 60 soal

Sumber: Draf Kuesioner Perilaku Belanja Online (PDF dari pemilik). Berkas ini dibangkitkan
dari `backend/db/lib/instrument-60.js` dengan `pnpm instrumen:docs`; jangan diedit manual.

Jumlah: 60 soal, 40 skala Likert, 20 pilihan ganda.

Skala Likert: 1 = Sangat Tidak Setuju; 2 = Tidak Setuju; 3 = Agak Tidak Setuju; 4 = Agak Setuju; 5 = Setuju; 6 = Sangat Setuju.

Pilihan ganda: pilih satu. Opsi F adalah opsi "lain"; responden wajib menuliskan jawabannya
(maks 200 karakter). Nilai tersimpan sebagai nomor opsi (A = 1 … F = 6) dan diekspor sebagai
huruf, dengan kolom `Soal_<kode>_Lain` untuk isian teks.

## Bagian A: Persepsi Produk dan Harga

1. **V01_1** (Pilihan ganda) Ketika menilai apakah harga suatu produk di toko online tergolong wajar, hal apa yang paling Anda utamakan?
   - A. Membandingkan harga produk sejenis di beberapa toko
   - B. Memeriksa spesifikasi dan kualitas yang ditawarkan
   - C. Menyesuaikan harga dengan anggaran pribadi
   - D. Melihat penilaian dan pengalaman pembeli lain
   - E. Mempertimbangkan manfaat produk dibandingkan harganya
   - F. Menggunakan pertimbangan lain _(isian lain)_
   - Butir sumber 1, tujuan asal: Harga produk ini wajar.

2. **V02_1** (Pilihan ganda) Saat memilih produk secara online, apa yang paling membantu Anda menentukan apakah produk tersebut sesuai kebutuhan?
   - A. Deskripsi fungsi dan kegunaan produk
   - B. Spesifikasi atau ukuran produk
   - C. Ulasan pembeli yang sudah menggunakan produk
   - D. Foto atau video penggunaan produk
   - E. Saran orang yang saya percaya
   - F. Pertimbangan lain _(isian lain)_
   - Butir sumber 4, tujuan asal: Produk ini dapat memenuhi kebutuhan saya.

3. **V14_1** (Pilihan ganda) Setelah menemukan produk menarik melalui media sosial, tindakan apa yang biasanya Anda lakukan?
   - A. Langsung membeli melalui tautan yang tersedia
   - B. Mencari produk serupa di marketplace untuk membandingkan harga
   - C. Memeriksa ulasan produk di platform lain
   - D. Memeriksa reputasi penjual lebih dahulu
   - E. Menyimpan produk untuk dipertimbangkan nanti
   - F. Melakukan tindakan lain _(isian lain)_
   - Butir sumber 40, tujuan asal: Setelah menemukan produk di media sosial, saya membandingkan harganya di marketplace.

4. **V15_1** (Skala Likert) Saya peka terhadap perbedaan harga antarplatform.
   - Butir sumber 43

5. **V01_2** (Skala Likert) Secara umum, produk yang saya beli saat berbelanja online sepadan dengan uang yang saya keluarkan.
   - Butir sumber 2

6. **V02_2** (Skala Likert) Produk yang saya beli secara online biasanya memiliki kualitas yang sesuai dengan iklannya.
   - Butir sumber 5

7. **V14_2** (Skala Likert) Saya memeriksa harga di marketplace sebelum membeli melalui media sosial.
   - Butir sumber 41

8. **V15_2** (Pilihan ganda) Jika dua toko online menjual produk sejenis dengan selisih harga kecil, bagaimana Anda biasanya memilih?
   - A. Memilih toko dengan total biaya paling rendah
   - B. Memilih toko dengan ulasan dan reputasi lebih baik
   - C. Memilih toko dengan pengiriman lebih cepat
   - D. Memilih toko yang pernah saya gunakan
   - E. Menunda pembelian untuk mencari alternatif
   - F. Mempertimbangkan faktor lain _(isian lain)_
   - Butir sumber 44, tujuan asal: Perbedaan harga yang kecil memengaruhi pilihan tempat saya membeli.

9. **V01_3** (Skala Likert) Saya merasa harga produk yang saya beli secara online cukup terjangkau.
   - Butir sumber 3

10. **V02_3** (Skala Likert) Secara keseluruhan, produk yang saya beli secara online biasanya berfungsi dengan baik.
    - Butir sumber 6

11. **V14_3** (Skala Likert) Perbedaan harga mendorong saya memeriksa platform lain.
    - Butir sumber 42

12. **V15_3** (Skala Likert) Saya mencari harga terendah sebelum membeli.
    - Butir sumber 45

## Bagian B: Faktor Psikologis dalam Keputusan Pembelian

13. **V03_1** (Skala Likert) Saya khawatir kehabisan waktu untuk membeli produk ketika ada penawaran dengan batas waktu tertentu.
    - Butir sumber 7

14. **V04_1** (Pilihan ganda) Ketika menerima rekomendasi produk saat berbelanja online, bagaimana Anda menentukan apakah produk itu dibutuhkan?
    - A. Mencocokkan dengan kebutuhan yang sudah direncanakan
    - B. Menilai kegunaan produk dalam aktivitas sehari-hari
    - C. Memeriksa apakah sudah memiliki produk serupa
    - D. Mempertimbangkan harga dan dana yang tersedia
    - E. Mengikuti rekomendasi karena terlihat menarik
    - F. Menggunakan cara lain _(isian lain)_
    - Butir sumber 10, tujuan asal: Produk yang direkomendasikan ini saya butuhkan.

15. **V05_1** (Skala Likert) Saya ingin segera membeli produk yang direkomendasikan kepada saya jika produk tersebut menarik perhatian saya.
    - Butir sumber 13

16. **V03_2** (Pilihan ganda) Saat melihat keterangan stok terbatas pada produk yang Anda minati, apa yang biasanya Anda lakukan?
    - A. Segera membeli agar tidak kehabisan
    - B. Memeriksa apakah informasi stok dapat dipercaya
    - C. Membandingkan dengan produk atau toko lain
    - D. Memastikan kembali apakah produk benar-benar dibutuhkan
    - E. Menyimpan produk dan memutuskan nanti
    - F. Melakukan tindakan lain _(isian lain)_
    - Butir sumber 8, tujuan asal: Saya mempertimbangkan jumlah produk ini yang terbatas.

17. **V04_2** (Skala Likert) Produk yang direkomendasikan kepada saya biasanya memiliki manfaat yang sesuai dengan kebutuhan saya.
    - Butir sumber 11

18. **V05_2** (Skala Likert) Ketika melihat rekomendasi produk yang menarik, saya langsung merasa ingin memilikinya.
    - Butir sumber 14

19. **V03_3** (Skala Likert) Saya khawatir produk yang saya inginkan akan kehabisan stok sebelum sempat membeli.
    - Butir sumber 9

20. **V04_3** (Skala Likert) Rekomendasi produk yang saya temukan saat berbelanja online biasanya sesuai dengan kebutuhan saya.
    - Butir sumber 12

21. **V05_3** (Pilihan ganda) Apa yang paling mungkin Anda lakukan ketika tertarik pada produk yang sebelumnya tidak direncanakan?
    - A. Langsung membelinya
    - B. Memasukkan ke keranjang tetapi belum membayar
    - C. Menyimpan produk ke daftar keinginan
    - D. Membandingkan produk dan harga terlebih dahulu
    - E. Mengabaikannya agar tetap sesuai rencana belanja
    - F. Melakukan tindakan lain _(isian lain)_
    - Butir sumber 15, tujuan asal: Saya tergoda membeli produk ini meski sebelumnya tidak berencana.

## Bagian C: Pengaruh Informasi dan Siaran Belanja

22. **V06_1** (Skala Likert) Saya dapat memperoleh informasi tentang produk dengan cepat ketika berbelanja online.
    - Butir sumber 16

23. **V07_1** (Skala Likert) Saya merasa lebih yakin membeli produk setelah melihat pengalaman pembeli lain.
    - Butir sumber 19

24. **V08_1** (Pilihan ganda) Ketika menonton siaran belanja, informasi visual apa yang paling membantu Anda menilai produk?
    - A. Demonstrasi cara menggunakan produk
    - B. Tampilan detail bahan, ukuran, atau fitur
    - C. Perbandingan dengan produk lain
    - D. Tampilan produk dari beberapa sudut
    - E. Contoh hasil pemakaian produk
    - F. Visualisasi lain _(isian lain)_
    - Butir sumber 22, tujuan asal: Siaran ini memperlihatkan cara menggunakan produk.

25. **V09_1** (Pilihan ganda) Hal apa yang paling membuat siaran belanja menarik untuk Anda tonton?
    - A. Penjelasan produk yang jelas
    - B. Cara pembawa siaran berinteraksi
    - C. Demonstrasi produk yang menarik
    - D. Promo yang disampaikan selama siaran
    - E. Suasana siaran yang menghibur
    - F. Hal lain _(isian lain)_
    - Butir sumber 25, tujuan asal: Siaran belanja ini menarik.

26. **V12_1** (Skala Likert) Saya sering menghabiskan waktu cukup lama untuk menonton siaran langsung belanja online.
    - Butir sumber 34

27. **V06_2** (Skala Likert) Saat menonton siaran langsung belanja online, saya dapat dengan cepat mengetahui pendapat penonton lain tentang produk yang ditawarkan.
    - Butir sumber 17

28. **V07_2** (Pilihan ganda) Ketika bertanya dalam siaran belanja langsung, respons seperti apa yang paling Anda harapkan?
    - A. Jawaban cepat dan langsung pada inti pertanyaan
    - B. Penjelasan rinci meskipun perlu menunggu
    - C. Demonstrasi produk sebagai jawaban
    - D. Jawaban disertai informasi harga dan ketersediaan
    - E. Rujukan ke deskripsi atau tautan informasi resmi
    - F. Bentuk respons lain _(isian lain)_
    - Butir sumber 20, tujuan asal: Pembawa siaran ini segera menanggapi pertanyaan penonton.

29. **V08_2** (Skala Likert) Siaran langsung belanja online biasanya memperlihatkan bentuk dan ciri-ciri produk dengan jelas.
    - Butir sumber 23

30. **V09_2** (Skala Likert) Saya merasa terhibur ketika melihat-lihat produk di marketplace meskipun tidak berniat membelinya.
    - Butir sumber 26

31. **V12_2** (Pilihan ganda) Apa alasan utama Anda bertahan menonton suatu siaran belanja lebih lama?
    - A. Masih mencari informasi produk
    - B. Menunggu jawaban atas pertanyaan
    - C. Ingin melihat demonstrasi produk lain
    - D. Menunggu penawaran atau promo tertentu
    - E. Merasa terhibur oleh siaran
    - F. Alasan lain _(isian lain)_
    - Butir sumber 35, tujuan asal: Saya biasanya menghabiskan banyak waktu menonton saluran ini.

32. **V06_3** (Pilihan ganda) Jika informasi suatu produk belum jelas, langkah apa yang biasanya Anda ambil sebelum membeli?
    - A. Mengajukan pertanyaan kepada penjual atau pembawa siaran
    - B. Membaca deskripsi dan tanya jawab yang tersedia
    - C. Mencari ulasan dari pembeli lain
    - D. Mencari informasi di situs atau platform lain
    - E. Menunda pembelian sampai informasinya jelas
    - F. Melakukan tindakan lain _(isian lain)_
    - Butir sumber 18, tujuan asal: Saya cepat menerima jawaban atas pertanyaan tentang produk ini.

33. **V07_3** (Skala Likert) Pembawa acara siaran langsung belanja online biasanya memberikan jawaban yang sesuai dengan pertanyaan penonton.
    - Butir sumber 21

34. **V08_3** (Skala Likert) Melalui siaran langsung belanja online, saya lebih mudah membayangkan bentuk asli produk yang ditawarkan.
    - Butir sumber 24

35. **V09_3** (Skala Likert) Saya merasa senang ketika menonton siaran langsung belanja online.
    - Butir sumber 27

36. **V12_3** (Skala Likert) Ketika menemukan siaran langsung belanja online yang menarik, saya ingin terus menontonnya lebih lama.
    - Butir sumber 36

## Bagian D: Kepercayaan dan Persepsi Risiko

37. **V10_1** (Pilihan ganda) Apa yang paling membuat Anda percaya pada kemampuan pembawa siaran dalam menjelaskan produk?
    - A. Pengalaman atau rekam jejaknya
    - B. Ketepatan dan kelengkapan informasi
    - C. Kemampuan menjawab pertanyaan penonton
    - D. Demonstrasi yang sesuai dengan penjelasan
    - E. Konsistensi dengan ulasan atau sumber lain
    - F. Faktor lain _(isian lain)_
    - Butir sumber 28, tujuan asal: Rekam jejak pembawa siaran ini membuat saya percaya pada kompetensinya.

38. **V11_1** (Skala Likert) Pembawa acara siaran langsung belanja online biasanya membantu saya merasa lebih yakin dalam memilih produk.
    - Butir sumber 31

39. **V16_1** (Skala Likert) Saya khawatir produk yang saya terima dari belanja online berbeda dengan foto atau video yang ditampilkan penjual.
    - Butir sumber 46

40. **V17_1** (Skala Likert) Saya percaya marketplace yang biasa saya gunakan dapat mengirimkan pesanan dengan baik.
    - Butir sumber 49

41. **V10_2** (Skala Likert) Saya merasa informasi produk yang disampaikan pembawa acara saat siaran langsung belanja online dapat dipercaya.
    - Butir sumber 29

42. **V11_2** (Pilihan ganda) Ketika pembawa siaran memberi rekomendasi produk, apa yang paling menunjukkan bahwa saran tersebut memperhatikan kepentingan pembeli?
    - A. Menjelaskan kelebihan dan kekurangan produk
    - B. Menanyakan kebutuhan pembeli sebelum menyarankan
    - C. Tidak memaksa pembeli segera checkout
    - D. Menyarankan alternatif yang lebih sesuai
    - E. Menyampaikan batasan atau risiko produk
    - F. Hal lain _(isian lain)_
    - Butir sumber 32, tujuan asal: Pembawa siaran ini memikirkan kepentingan saya saat memberi saran.

43. **V16_2** (Skala Likert) Saya khawatir kehilangan uang saat membeli melalui media sosial.
    - Butir sumber 47

44. **V17_2** (Pilihan ganda) Perlindungan konsumen apa yang paling Anda harapkan dari marketplace?
    - A. Prosedur pengembalian barang atau dana yang jelas
    - B. Perlindungan pembayaran sampai pesanan diterima
    - C. Bantuan layanan pelanggan yang mudah diakses
    - D. Penyelesaian keluhan secara adil
    - E. Informasi transaksi dan pengiriman yang transparan
    - F. Perlindungan lain _(isian lain)_
    - Butir sumber 50, tujuan asal: Marketplace ini melindungi hak saya sebagai konsumen.

45. **V10_3** (Skala Likert) Saya mengandalkan penjelasan pembawa acara siaran langsung belanja online untuk membantu memilih produk.
    - Butir sumber 30

46. **V11_3** (Skala Likert) Saya percaya pembawa acara siaran langsung belanja online juga mempertimbangkan kebutuhan pembeli ketika memberikan rekomendasi produk.
    - Butir sumber 33

47. **V16_3** (Pilihan ganda) Apa langkah utama Anda untuk mengurangi risiko penipuan saat membeli produk melalui media sosial?
    - A. Memeriksa identitas dan rekam jejak penjual
    - B. Membaca ulasan pembeli terdahulu
    - C. Menggunakan metode pembayaran dengan perlindungan pembeli
    - D. Memastikan detail produk dan kebijakan pengembalian
    - E. Memilih bertransaksi melalui marketplace tepercaya
    - F. Melakukan langkah lain _(isian lain)_
    - Butir sumber 48, tujuan asal: Saya khawatir ditipu saat membeli melalui media sosial.

48. **V17_3** (Skala Likert) Saya percaya marketplace yang biasa saya gunakan dapat menyelesaikan masalah antara pembeli dan penjual secara adil.
    - Butir sumber 51

## Bagian E: Perilaku Penyelesaian Pembelian

49. **V13_1** (Skala Likert) Saya sering berhenti berbelanja sebelum membuka halaman penyelesaian pesanan.
    - Butir sumber 37

50. **V13_2** (Pilihan ganda) Apa alasan yang paling sering membuat Anda memasukkan produk ke keranjang tetapi belum melakukan pembayaran?
    - A. Masih membandingkan harga atau produk
    - B. Menunggu promo atau gratis ongkir
    - C. Total biaya melebihi anggaran
    - D. Masih ragu terhadap kualitas atau penjual
    - E. Belum benar-benar membutuhkan produk tersebut
    - F. Alasan lain _(isian lain)_
    - Butir sumber 38, tujuan asal: Saya sering memasukkan barang ke keranjang tanpa melanjutkan pesanan.

51. **V13_3** (Skala Likert) Saya sering meninggalkan keranjang sebelum menyelesaikan pesanan.
    - Butir sumber 39

## Bagian F: Pengalaman, Kepuasan, dan Loyalitas

52. **V18_1** (Skala Likert) Secara keseluruhan, pengalaman saya berbelanja online selama ini menyenangkan.
    - Butir sumber 52

53. **V19_1** (Skala Likert) Saya merasa puas dengan pengalaman berbelanja di toko online yang biasa saya gunakan.
    - Butir sumber 55

54. **V20_1** (Skala Likert) Saya ingin kembali membeli produk dari toko online yang pernah memberikan pengalaman belanja yang baik kepada saya.
    - Butir sumber 58

55. **V18_2** (Pilihan ganda) Faktor apa yang paling membuat proses belanja di toko online terasa nyaman bagi Anda?
    - A. Tampilan aplikasi mudah dipahami
    - B. Informasi produk mudah ditemukan
    - C. Proses pemesanan dan pembayaran sederhana
    - D. Penjual responsif ketika dihubungi
    - E. Informasi pengiriman jelas
    - F. Faktor lain _(isian lain)_
    - Butir sumber 53, tujuan asal: Saya nyaman selama proses pembelian di toko daring ini.

56. **V19_2** (Skala Likert) Toko online tempat saya biasa berbelanja umumnya memberikan pelayanan dan produk sesuai dengan harapan saya.
    - Butir sumber 56

57. **V20_2** (Pilihan ganda) Dalam kondisi apa Anda paling mungkin merekomendasikan toko online kepada orang lain?
    - A. Produk yang diterima sesuai deskripsi
    - B. Harga dan total biaya dianggap sepadan
    - C. Pelayanan penjual memuaskan
    - D. Pengiriman dan pengemasan baik
    - E. Pengalaman berbelanja secara keseluruhan positif
    - F. Kondisi lain _(isian lain)_
    - Butir sumber 59, tujuan asal: Saya akan merekomendasikan toko daring ini kepada orang lain.

58. **V18_3** (Skala Likert) Saya merasa nyaman ketika menggunakan toko online yang biasa saya gunakan.
    - Butir sumber 54

59. **V19_3** (Pilihan ganda) Aspek pelayanan toko online apa yang paling menentukan kepuasan Anda?
    - A. Kecepatan respons penjual
    - B. Ketepatan pesanan yang diterima
    - C. Penanganan masalah atau komplain
    - D. Kejelasan informasi selama pembelian
    - E. Kecepatan dan ketepatan pengiriman
    - F. Aspek lain _(isian lain)_
    - Butir sumber 57, tujuan asal: Saya puas dengan pelayanan toko daring ini.

60. **V20_3** (Skala Likert) Saya cenderung memilih toko online yang sudah saya percaya dibandingkan mencoba toko baru.
    - Butir sumber 60
