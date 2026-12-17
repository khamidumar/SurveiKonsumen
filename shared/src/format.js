import { formatRupiah } from './money.js';

/** Jumlah terjual ringkas untuk kartu produk: `850 terjual`, `1,2rb+ terjual`. */
export function formatTerjual(n) {
  if (n >= 1000) {
    const rb = (n / 1000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `${rb}rb+ terjual`;
  }
  return `${n} terjual`;
}

/** Persen diskon untuk lencana: `round((1 - diskon/normal) * 100)`, null bila tidak ada diskon. */
export function discountPercent(hargaNormal, hargaDiskon) {
  if (!hargaDiskon || hargaDiskon <= 0 || hargaDiskon >= hargaNormal) return null;
  return Math.round((1 - hargaDiskon / hargaNormal) * 100);
}

/** Harga efektif: `hargaDiskon ?? hargaNormal` (BR-04). */
export function effectivePrice({ hargaNormal, hargaDiskon }) {
  return hargaDiskon ?? hargaNormal;
}

/** Keterangan ongkir di kartu produk: 0 = `Gratis ongkir`, selain itu `Ongkir Rp 12.000`. */
export function formatOngkir(ongkir) {
  return ongkir === 0 ? 'Gratis ongkir' : `Ongkir ${formatRupiah(ongkir)}`;
}

/** ID responden untuk ekspor & tampilan: `R-00042`. */
export function formatRespondentId(seq) {
  return `R-${String(seq).padStart(5, '0')}`;
}
