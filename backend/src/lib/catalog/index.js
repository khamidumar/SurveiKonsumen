import { shuffleWithSeed } from '../prng.js';
import { orderForDisplay } from './order.js';
import { pickFromPool } from './pick.js';

/** Field produk yang dibekukan di `product_displays.snapshot` (aturan snapshot AGENTS §4.6). */
export function toSnapshot(p) {
  return {
    kode: p.kode,
    grup: p.grup,
    nama: p.nama,
    kategori: p.kategori,
    genderTag: p.genderTag,
    hargaNormal: p.hargaNormal,
    hargaDiskon: p.hargaDiskon,
    rating: p.rating,
    jumlahTerjual: p.jumlahTerjual,
    kriteria: p.kriteria,
    fotoUrl: p.fotoUrl,
    deskripsi: p.deskripsi,
  };
}

export function isDominantForGender(gender, tag) {
  if (tag === 'UNISEX') return true;
  return gender === 'LAKI_LAKI' ? tag === 'PRIA' : tag === 'WANITA';
}

function isOppositeForGender(gender, tag) {
  return gender === 'LAKI_LAKI' ? tag === 'WANITA' : tag === 'PRIA';
}

/** PRD §10 langkah 2: kuota Qd/Qo; kekurangan satu pool diambil dari pool lain. */
export function computeQuotas(n, dominantRatio, dominantSize, oppositeSize) {
  const warnings = [];
  let qd = Math.round((n * dominantRatio) / 100);
  let qo = n - qd;
  if (dominantSize < qd) {
    warnings.push(
      `[catalog] dominant pool kurang (butuh ${qd}, ada ${dominantSize}), ${qd - dominantSize} diambil dari pool lawan`,
    );
    qd = dominantSize;
    qo = n - qd;
  }
  if (oppositeSize < qo) {
    warnings.push(
      `[catalog] opposite pool kurang (butuh ${qo}, ada ${oppositeSize}), ${qo - oppositeSize} diambil dari pool dominan`,
    );
    qo = oppositeSize;
    qd = Math.min(dominantSize, n - qo);
  }
  qd = Math.max(0, Math.min(qd, dominantSize));
  qo = Math.max(0, Math.min(qo, oppositeSize));
  if (qd + qo < n) {
    qd += Math.min(n - (qd + qo), dominantSize - qd);
    qo += Math.min(n - (qd + qo), oppositeSize - qo);
  }
  return { qd, qo, warnings };
}

function validateInput({ catalogSize, dominantRatio }) {
  if (!Number.isInteger(catalogSize) || catalogSize < 0) {
    throw new RangeError('catalogSize harus integer >= 0');
  }
  if (!Number.isInteger(dominantRatio) || dominantRatio < 0 || dominantRatio > 100) {
    throw new RangeError('dominantRatio harus 0-100');
  }
}

/**
 * Bangun katalog deterministik (PRD §10). Fungsi murni: input sama ⇒ hasil sama.
 * `products` = produk aktif belum dihapus.
 */
export function buildCatalog(input) {
  validateInput(input);
  const { gender, seed, catalogSize, dominantRatio, randomizeCatalogOrder, products } = input;
  const n = Math.min(catalogSize, products.length);

  const dominantPool = products.filter((p) => isDominantForGender(gender, p.genderTag));
  const oppositePool = products.filter((p) => isOppositeForGender(gender, p.genderTag));
  const { qd, qo, warnings } = computeQuotas(
    n,
    dominantRatio,
    dominantPool.length,
    oppositePool.length,
  );

  const domPick = pickFromPool(dominantPool, qd, seed + 101, 'dominant');
  const oppPick = pickFromPool(oppositePool, qo, seed + 202, 'opposite');
  warnings.push(...domPick.warnings, ...oppPick.warnings);

  const seen = new Set();
  const combined = [];
  const add = (product, isDominant) => {
    if (seen.has(product.id)) return;
    seen.add(product.id);
    combined.push({ product, isDominant });
  };
  domPick.picked.forEach((p) => add(p, true));
  oppPick.picked.forEach((p) => add(p, false));
  if (combined.length < n) {
    const leftovers = shuffleWithSeed(
      products.filter((p) => !seen.has(p.id)),
      seed + 303,
    );
    for (const p of leftovers) {
      if (combined.length >= n) break;
      add(p, isDominantForGender(gender, p.genderTag));
    }
  }

  const ordered = orderForDisplay(combined.slice(0, n), seed, randomizeCatalogOrder);
  const items = ordered.map((entry, idx) => ({
    productId: entry.product.id,
    position: idx + 1,
    isDominant: entry.isDominant,
    snapshot: toSnapshot(entry.product),
  }));
  return {
    items,
    dominantCount: items.filter((i) => i.isDominant).length,
    oppositeCount: items.filter((i) => !i.isDominant).length,
    warnings,
  };
}
