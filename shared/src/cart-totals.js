/**
 * Total keranjang (dipakai server dan klien agar tampilan optimistis = hasil server).
 * Ongkir ditagih sekali per produk, berapa pun qty-nya; ongkir yang tidak ada = 0.
 * `totalBelanja` = total bayar (barang + ongkir) dan harus <= saldo awal (BR-03).
 */
export function cartTotals(items) {
  let totalBarang = 0;
  let totalOngkir = 0;
  let jumlahItem = 0;
  for (const it of items) {
    totalBarang += it.hargaSatuan * it.qty;
    totalOngkir += it.ongkir ?? 0;
    jumlahItem += it.qty;
  }
  return { totalBarang, totalOngkir, totalBelanja: totalBarang + totalOngkir, jumlahItem };
}
