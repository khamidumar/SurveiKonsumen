/**
 * Pembaruan keranjang optimistis di klien. Hanya untuk tampilan sementara: server tetap
 * sumber kebenaran dan membalas dengan keranjang final (atau error → rollback).
 */
export function withQty(cart, product, qty) {
  const existing = cart.items.find((i) => i.productId === product.id);
  let items;
  if (qty <= 0) {
    items = cart.items.filter((i) => i.productId !== product.id);
  } else if (existing) {
    items = cart.items.map((i) =>
      i.productId === product.id ? { ...i, qty, subtotal: qty * i.hargaSatuan } : i,
    );
  } else {
    const addSeq = cart.items.reduce((m, i) => Math.max(m, i.addSeq), 0) + 1;
    items = [
      ...cart.items,
      {
        productId: product.id,
        nama: product.nama,
        kode: product.kode,
        fotoUrl: product.fotoUrl,
        hargaSatuan: product.hargaEfektif,
        qty,
        subtotal: qty * product.hargaEfektif,
        addSeq,
      },
    ];
  }
  const totalBelanja = items.reduce((s, i) => s + i.subtotal, 0);
  return {
    ...cart,
    items,
    totalBelanja,
    sisaSaldo: cart.saldoAwal - totalBelanja,
    jumlahItem: items.reduce((s, i) => s + i.qty, 0),
  };
}

export function qtyOf(cart, productId) {
  return cart?.items.find((i) => i.productId === productId)?.qty ?? 0;
}

/** Chip kategori: "Semua" lalu kategori sesuai urutan kemunculan di katalog. */
export function categoriesOf(products) {
  return ['Semua', ...new Set(products.map((p) => p.kategori))];
}

/** Bintang teks: ★ penuh, ½ bila sisa ≥ 0,5, ☆ sisanya (total 5). */
export function starText(rating) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(Math.max(0, 5 - full - (half ? 1 : 0)));
}
