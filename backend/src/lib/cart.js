import { cartTotals } from '@survei/shared/cart-totals.js';
import { effectivePrice } from '@survei/shared/format.js';

export { cartTotals };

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

/**
 * Ongkir produk dari snapshot (ditagih sekali per produk). Snapshot sebelum v1.14 tidak
 * punya field ini dan memang tanpa ongkir, jadi dibaca 0. Nilai rusak dilempar sebagai error.
 */
export function ongkirFromSnapshot(snapshot) {
  const ongkir = snapshot?.ongkir;
  if (ongkir === undefined || ongkir === null) return 0;
  if (!Number.isInteger(ongkir) || ongkir < 0) throw new Error('Snapshot ongkir tidak valid.');
  return ongkir;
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
    ongkir: ongkirFromSnapshot(s),
    addSeq: row.addSeq,
  };
}

/** Ringkasan keranjang untuk klien. */
export function cartView(rows, saldoAwal, maxQtyPerProduct) {
  const items = rows.map(toCartItem);
  const { totalBarang, totalOngkir, totalBelanja, jumlahItem } = cartTotals(items);
  return {
    items,
    saldoAwal,
    totalBarang,
    totalOngkir,
    totalBelanja,
    sisaSaldo: saldoAwal - totalBelanja,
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
    hargaNormal: s.hargaNormal,
    hargaDiskon,
    hargaEfektif: effectivePrice({ hargaNormal: s.hargaNormal, hargaDiskon }),
    rating: Number(s.rating ?? 0),
    jumlahTerjual: Number.isInteger(s.jumlahTerjual) ? s.jumlahTerjual : 0,
    ongkir: ongkirFromSnapshot(s),
    fotoUrl: typeof s.fotoUrl === 'string' ? s.fotoUrl : null,
    deskripsi: typeof s.deskripsi === 'string' && s.deskripsi.trim() ? s.deskripsi : null,
  };
}
