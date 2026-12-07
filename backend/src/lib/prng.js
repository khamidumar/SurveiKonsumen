/**
 * PRNG deterministik (Mulberry32). Seed sama selalu menghasilkan urutan sama.
 * Dipakai untuk katalog & urutan soal (PRD §10).
 */
export function mulberry32(seed) {
  if (!Number.isFinite(seed)) throw new RangeError('Seed harus berupa angka.');
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates deterministik berbasis seed. Tidak mengubah array asli. */
export function shuffleWithSeed(items, seed) {
  const result = [...items];
  const random = mulberry32(seed);
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Seed integer positif dari string (FNV-1a). */
export function seedFromString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
