import { orderForDisplay } from './order.js';

/** Field produk yang dibekukan di `product_displays.snapshot` (aturan snapshot AGENTS §4.6). */
export function toSnapshot(p) {
  return {
    kode: p.kode,
    grup: p.grup,
    nama: p.nama,
    kategori: p.kategori,
    hargaNormal: p.hargaNormal,
    hargaDiskon: p.hargaDiskon,
    rating: p.rating,
    jumlahTerjual: p.jumlahTerjual,
    ongkir: p.ongkir,
    kriteria: p.kriteria,
    fotoUrl: p.fotoUrl,
    deskripsi: p.deskripsi,
  };
}

/**
 * Bangun katalog (PRD §10, v1.7): semua produk aktif tampil ke semua responden, tepat sekali.
 * Fungsi murni: seed + produk + setting sama ⇒ urutan sama. `products` = aktif & belum dihapus.
 */
export function buildCatalog({ seed, randomizeCatalogOrder, products }) {
  if (!Number.isInteger(seed)) throw new RangeError('seed harus integer');
  const unique = [...new Map(products.map((p) => [p.id, p])).values()];
  const ordered = orderForDisplay(
    unique.map((product) => ({ product })),
    seed,
    randomizeCatalogOrder,
  );
  return {
    items: ordered.map((entry, idx) => ({
      productId: entry.product.id,
      position: idx + 1,
      snapshot: toSnapshot(entry.product),
    })),
  };
}
