-- 006: ongkir per produk (PRD v1.14). Ongkir ditagih sekali per produk di keranjang
-- (berapa pun qty). 0 = gratis ongkir. Data lama otomatis 0, sesuai yang dulu dilihat
-- responden (belum ada ongkir).
-- orders.total_belanja = total bayar (barang + ongkir), sehingga CHECK sisa_saldo di 001
-- tetap berlaku; total_ongkir menyimpan bagian ongkirnya.

ALTER TABLE products
  ADD COLUMN ongkir INTEGER NOT NULL DEFAULT 0 CHECK (ongkir >= 0);

ALTER TABLE order_items
  ADD COLUMN ongkir INTEGER NOT NULL DEFAULT 0 CHECK (ongkir >= 0);

ALTER TABLE orders
  ADD COLUMN total_ongkir INTEGER NOT NULL DEFAULT 0
    CHECK (total_ongkir >= 0 AND total_ongkir <= total_belanja);
