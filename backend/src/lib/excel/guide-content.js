/**
 * Isi panduan kecenderungan: temuan jurnal (rujukan, halaman PDF, temuan) dipisahkan dari
 * tafsiran aplikasi. Sumber: berkas di `docs/SURVEI PERILAKU KONSUMEN/Artikel`; halaman =
 * halaman PDF. Jangan menambah klaim tanpa memeriksanya di artikel. Nama, arti, soal, dan
 * ambang tidak ditulis di sini: diambil dari `@survei/shared/profile/config.js`.
 */
export const GUIDE = {
  H: {
    strength: 'Terbatas',
    sources: [
      [
        'Tran & Khoa (2026)',
        '1, 15',
        'Pada 423 konsumen Gen Z di Vietnam, perbandingan harga menjembatani penemuan produk di media sosial dengan penilaian risikonya. Kepekaan terhadap harga memperkuat jalur tersebut.',
      ],
    ],
    note: 'Artikel ini membahas perbandingan dan kepekaan harga sebagai perilaku, bukan sebagai tipe orang. Sebutan "Pemburu harga" adalah nama yang diberikan aplikasi ini.',
  },
  K: {
    strength: 'Sedang',
    sources: [
      [
        'Helmi dkk. (2023)',
        '6-7',
        'Pada 400 pembeli daring muda di Indonesia, orientasi kualitas muncul sebagai salah satu dari tujuh gaya belanja: mencari pilihan terbaik dan punya standar tinggi.',
      ],
      [
        'Guo dkk. (2023)',
        '1',
        'Pada 402 peserta, makin tinggi keterlibatan kognitif terhadap produk (termasuk karena dibutuhkan), makin banyak informasi yang dicari.',
      ],
    ],
    note: 'Dukungan untuk "mementingkan mutu" cukup jelas. Penggabungan mutu dengan "kebutuhan" adalah rancangan aplikasi; tidak ada artikel yang menyatukannya menjadi satu tipe.',
  },
  S: {
    strength: 'Kuat',
    sources: [
      [
        'Chen dkk. (2022)',
        '1',
        'Percobaan pelacakan mata: cara konsumen memperhatikan ulasan berkaitan dengan niat membeli, dan ulasan negatif lebih diperhatikan.',
      ],
      [
        'Ishomi & Abidin (2024)',
        '1',
        'Pada 286 pengguna Shopee, ulasan pelanggan berpengaruh langsung terhadap niat membeli.',
      ],
      [
        'Wang dkk. (2024)',
        '1',
        'Dari 8.693 ulasan, ulasan berisi teks dinilai lebih membantu, tetapi manfaatnya berkurang bila informasinya terlalu banyak.',
      ],
    ],
    note: 'Ketiga artikel menunjukkan ulasan memengaruhi keputusan. Sebutan "Pengikut ulasan" untuk orang yang skornya tertinggi di sini adalah rancangan aplikasi.',
  },
  I: {
    strength: 'Kuat',
    sources: [
      [
        'Gong & Jiang (2023)',
        '1, 10',
        'Pada 504 penonton siaran belanja di Tiongkok, kelangkaan stok yang dirasakan menambah keterlibatan dengan produk, lalu mendorong keinginan dan tindakan membeli impulsif.',
      ],
      [
        'Wiranata & Hananto (2020)',
        '1',
        'Pada 211 pembeli fesyen daring di Indonesia, promosi penjualan berpengaruh positif terhadap pembelian impulsif.',
      ],
      [
        'Helmi dkk. (2023)',
        '7-8',
        'Impulsif muncul sebagai salah satu gaya belanja pembeli daring muda Indonesia: sering membeli spontan dan kadang menyesal.',
      ],
      [
        'Guo dkk. (2023)',
        '1',
        'Stok terbatas melemahkan pencarian informasi pada konsumen dengan keterlibatan kognitif tinggi.',
      ],
    ],
    note: 'Dorongan impulsif didukung langsung. Skor tinggi menunjukkan kecenderungan yang diakui sendiri, bukan bukti bahwa orang itu sering menyesal atau boros.',
  },
  W: {
    strength: 'Sedang',
    sources: [
      [
        'Bell dkk. (2020)',
        '2, 5, 6',
        'Tinjauan pustaka: keraguan, kekhawatiran keamanan, dan persepsi risiko berkaitan dengan transaksi yang dibatalkan, terutama di tahap pembayaran.',
      ],
      [
        'Hipólito dkk. (2025)',
        '10',
        'Pada 212 responden di Portugal, makin tinggi kepercayaan, makin rendah risiko yang dirasakan.',
      ],
      [
        'Lăzăroiu dkk. (2020)',
        '4',
        'Tinjauan pustaka: kepercayaan yang lebih tinggi cenderung menurunkan risiko belanja yang dirasakan.',
      ],
      [
        'Irawan dkk. (2025)',
        '1',
        'Pada 274 pembeli di Pakistan, keranjang juga ditinggalkan karena alasan lain, misalnya kunjungan ke halaman obral. Jadi menahan pembayaran tidak selalu berarti waspada.',
      ],
    ],
    note: 'Kaitan risiko dengan penundaan pembayaran didukung. Menyatukan persepsi risiko dan pengabaian keranjang menjadi satu tipe adalah rancangan aplikasi.',
  },
  P: {
    strength: 'Sedang',
    sources: [
      [
        'Chang dkk. (2024)',
        '1, 10',
        'Pada 682 pengguna siaran belanja di Indonesia, kepercayaan berbasis penilaian dan kepercayaan emosional berkaitan dengan niat membeli.',
      ],
      [
        'Hipólito dkk. (2025)',
        '10',
        'Kepercayaan kepada penjual daring berkaitan dengan kepuasan belanja yang lebih tinggi.',
      ],
      [
        'Ishomi & Abidin (2024)',
        '1, 12',
        'Kepercayaan berpengaruh tidak langsung terhadap niat membeli di Shopee.',
      ],
    ],
    note: 'Bagian "percaya" didukung jurnal. Bagian "praktis" (cepat tanpa banyak membandingkan) tidak diukur langsung oleh artikel yang dikutip; itu tafsiran aplikasi.',
  },
};

export const REFERENCES = [
  {
    cite: 'Bell dkk. (2020)',
    apa: 'Bell, L., McCloy, R., Butler, L., & Vogt, J. (2020). Motivational and affective factors underlying consumer dropout and transactional success in eCommerce: An overview. Frontiers in Psychology, 11, Article 1546. https://doi.org/10.3389/fpsyg.2020.01546',
  },
  {
    cite: 'Chang dkk. (2024)',
    apa: 'Chang, Y.-H., Silalahi, A. D. K., Eunike, I. J., & Riantama, D. (2024). Socio-technical systems and trust transfer in live streaming e-commerce: Analyzing stickiness and purchase intentions with SEM-fsQCA. Frontiers in Communication, 9, Article 1305409. https://doi.org/10.3389/fcomm.2024.1305409',
  },
  {
    cite: 'Chen dkk. (2022)',
    apa: 'Chen, T., Samaranayake, P., Cen, X., Qi, M., & Lan, Y.-C. (2022). The impact of online reviews on consumers’ purchasing decisions: Evidence from an eye-tracking study. Frontiers in Psychology, 13, Article 865702. https://doi.org/10.3389/fpsyg.2022.865702',
  },
  {
    cite: 'Gong & Jiang (2023)',
    apa: 'Gong, X., & Jiang, X. (2023). Understanding consumer impulse buying in livestreaming commerce: The product involvement perspective. Frontiers in Psychology, 14, Article 1104349. https://doi.org/10.3389/fpsyg.2023.1104349',
  },
  {
    cite: 'Guo dkk. (2023)',
    apa: 'Guo, Y., Chen, X., & Wang, C. (2023). Consumer information search in live-streaming: Product involvement and the moderating role of scarcity promotion and impulsiveness. Sustainability, 15(14), Article 11361. https://doi.org/10.3390/su151411361',
  },
  {
    cite: 'Helmi dkk. (2023)',
    apa: 'Helmi, A., Komaladewi, R., Sarasi, V., & Yolanda, L. (2023). Characterizing young consumer online shopping style: Indonesian evidence. Sustainability, 15(5), Article 3988. https://doi.org/10.3390/su15053988',
  },
  {
    cite: 'Hipólito dkk. (2025)',
    apa: 'Hipólito, F., Dias, Á., & Pereira, L. (2025). Influence of consumer trust, return policy, and risk perception on satisfaction with the online shopping experience. Systems, 13(3), Article 158. https://doi.org/10.3390/systems13030158',
  },
  {
    cite: 'Irawan dkk. (2025)',
    apa: 'Irawan, T. T., Hariani, S., Hwee, T. S., Malik, H. A. S., Abdullah, N. A. H. N., & Fakhrorazi, A. (2025). Why do consumers abandon the e-carts? Journal of Theoretical and Applied Electronic Commerce Research, 20(2), Article 57. https://doi.org/10.3390/jtaer20020057',
  },
  {
    cite: 'Ishomi & Abidin (2024)',
    apa: 'Ishomi, F. Z., & Abidin, Z. (2024). The effect of online customer reviews, perceived value, and perceived trust on purchase intention at the Shopee marketplace with the technology acceptance model approach. Journal of Advances in Information Systems and Technology, 6(2), 326-345. https://doi.org/10.15294/jaist.v6i2.8595',
  },
  {
    cite: 'Lăzăroiu dkk. (2020)',
    apa: 'Lăzăroiu, G., Neguriţă, O., Grecu, I., Grecu, G., & Mitran, P. C. (2020). Consumers’ decision-making process on social commerce platforms: Online trust, perceived risk, and purchase intentions. Frontiers in Psychology, 11, Article 890. https://doi.org/10.3389/fpsyg.2020.00890',
  },
  {
    cite: 'Tran & Khoa (2026)',
    apa: 'Tran, A. V., & Khoa, B. T. (2026). The consumer decision journey of Gen Z in cross-platform commerce: From social commerce stimuli to e-marketplace purchase completion. Journal of Theoretical and Applied Electronic Commerce Research, 21(5), Article 132. https://doi.org/10.3390/jtaer21050132',
  },
  {
    cite: 'Wang dkk. (2024)',
    apa: 'Wang, L., Che, G., Hu, J., & Chen, L. (2024). Online review helpfulness and information overload: The roles of text, image, and video elements. Journal of Theoretical and Applied Electronic Commerce Research, 19(2), 1243-1266. https://doi.org/10.3390/jtaer19020064',
  },
  {
    cite: 'Wiranata & Hananto (2020)',
    apa: 'Wiranata, A. T., & Hananto, A. (2020). Do website quality, fashion consciousness, and sales promotion increase impulse buying behavior of e-commerce buyers? Indonesian Journal of Business and Entrepreneurship, 6(1), 74-85. https://doi.org/10.17358/ijbe.6.1.74',
  },
];
