import { shuffleWithSeed } from '../prng.js';

/** Urutan string berdasarkan code unit: sama di semua mesin (tidak bergantung locale/ICU). */
export function compareStrings(a, b) {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

const grupAt = (arr, i) => arr[i]?.product.grup;

/** Cari posisi j > i yang bisa ditukar dengan i tanpa membuat dua varian grup sama bersebelahan. */
function forwardSwapIndex(arr, i) {
  const current = grupAt(arr, i);
  for (let j = i + 1; j < arr.length; j += 1) {
    const okPrev = grupAt(arr, j) !== grupAt(arr, i - 1);
    const okAtJPrev = j - 1 < 0 || grupAt(arr, j - 1) !== current;
    const okAtJNext = j + 1 >= arr.length || grupAt(arr, j + 1) !== current;
    if (okPrev && okAtJPrev && okAtJNext) return j;
  }
  return -1;
}

/** Cari posisi j < i - 1 yang aman ditukar dengan i. */
function backwardSwapIndex(arr, i) {
  const current = grupAt(arr, i);
  for (let j = 0; j < i - 1; j += 1) {
    const candidate = grupAt(arr, j);
    const okJPrev = j === 0 || grupAt(arr, j - 1) !== current;
    const okJNext = grupAt(arr, j + 1) !== current;
    const okIPrev = grupAt(arr, i - 1) !== candidate;
    const okINext = i + 1 >= arr.length || grupAt(arr, i + 1) !== candidate;
    if (okJPrev && okJNext && okIPrev && okINext) return j;
  }
  return -1;
}

/** Satu putaran perbaikan; true bila tidak ada lagi yang ditukar. */
function fixAdjacencyPass(arr) {
  let fixed = true;
  for (let i = 1; i < arr.length; i += 1) {
    if (grupAt(arr, i) !== grupAt(arr, i - 1)) continue;
    let j = forwardSwapIndex(arr, i);
    if (j < 0) j = backwardSwapIndex(arr, i);
    if (j >= 0) {
      [arr[i], arr[j]] = [arr[j], arr[i]];
      fixed = false;
    }
  }
  return fixed;
}

/**
 * PRD §10: acak dengan seed responden, atau urut `kode` (lalu `id`) bila acak dimatikan.
 * Varian satu grup tidak dibiarkan bersebelahan bila ada lebih dari satu grup.
 */
export function orderForDisplay(items, seed, randomizeCatalogOrder) {
  if (items.length <= 1) return items;
  // Urutan kanonik dulu: hasil tidak bergantung pada urutan baris dari database.
  const canonical = [...items].sort(
    (a, b) =>
      compareStrings(a.product.kode, b.product.kode) || compareStrings(a.product.id, b.product.id),
  );
  if (!randomizeCatalogOrder) return canonical;
  const arr = shuffleWithSeed(canonical, seed + 7001);
  if (new Set(items.map((i) => i.product.grup)).size <= 1) return arr;

  const maxPasses = arr.length * arr.length;
  for (let pass = 0; pass < maxPasses; pass += 1) {
    if (fixAdjacencyPass(arr)) break;
  }
  return arr;
}
