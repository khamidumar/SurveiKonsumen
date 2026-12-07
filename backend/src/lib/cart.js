import { effectivePrice } from '@survei/shared/format.js';

/**
 * Harga satuan dari snapshot katalog (sumber kebenaran harga): `hargaDiskon ?? hargaNormal`.
 * Snapshot rusak dilempar sebagai error (tidak pernah dianggap 0).
 */
export function priceFromSnapshot(snapshot) {
  const hargaNormal = snapshot?.hargaNormal;
  if (!Number.isInteger(hargaNormal) || hargaNormal <= 0) {
    throw new Error('Snapshot harga tidak valid.');
  }
  const hargaDiskon = Number.isInteger(snapshot.hargaDiskon) ? snapshot.hargaDiskon : null;
  return effectivePrice({ hargaNormal, hargaDiskon });
}

export function cartTotals(items) {
  return {
    total: items.reduce((sum, it) => sum + it.hargaSatuan * it.qty, 0),
    jumlahItem: items.reduce((sum, it) => sum + it.qty, 0),
  };
}

/** Baris keranjang (qty + snapshot) → item tampilan. */
export function toCartItem(row) {
  const s = row.snapshot;
  const hargaSatuan = priceFromSnapshot(s);
  return {
    productId: row.productId,
    nama: String(s.nama ?? ''),
    kode: String(s.kode ?? ''),
    fotoUrl: typeof s.fotoUrl === 'string' ? s.fotoUrl : null,
    hargaSatuan,
    qty: row.qty,
    subtotal: hargaSatuan * row.qty,
    addSeq: row.addSeq,
  };
}

/** Ringkasan keranjang untuk klien. */
export function cartView(rows, saldoAwal, maxQtyPerProduct) {
  const items = rows.map(toCartItem);
  const { total, jumlahItem } = cartTotals(items);
  return {
    items,
    saldoAwal,
    totalBelanja: total,
    sisaSaldo: saldoAwal - total,
    jumlahItem,
    maxQtyPerProduct,
  };
}

/** Snapshot katalog → produk untuk klien, tanpa `kriteria` dan penanda dominan. */
export function toClientProduct(productId, position, s) {
  if (!Number.isInteger(s?.hargaNormal)) return null;
  const hargaDiskon = Number.isInteger(s.hargaDiskon) ? s.hargaDiskon : null;
  return {
    id: productId,
    position,
    kode: String(s.kode ?? ''),
    grup: String(s.grup ?? ''),
    nama: String(s.nama ?? ''),
    kategori: String(s.kategori ?? ''),
    genderTag: s.genderTag ?? 'UNISEX',
    hargaNormal: s.hargaNormal,
    hargaDiskon,
    hargaEfektif: effectivePrice({ hargaNormal: s.hargaNormal, hargaDiskon }),
    rating: Number(s.rating ?? 0),
    jumlahTerjual: Number.isInteger(s.jumlahTerjual) ? s.jumlahTerjual : 0,
    fotoUrl: typeof s.fotoUrl === 'string' ? s.fotoUrl : null,
    deskripsi: typeof s.deskripsi === 'string' && s.deskripsi.trim() ? s.deskripsi : null,
  };
}
