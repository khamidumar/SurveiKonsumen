import { shuffleWithSeed } from '../prng.js';

/** Urutan string berdasarkan code unit: sama di semua mesin (tidak bergantung locale/ICU). */
export function compareStrings(a, b) {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

/** Hash kecil deterministik untuk seed turunan per grup. */
export function hashSmall(s) {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function groupByGrup(products) {
  const map = new Map();
  for (const p of products) {
    if (!map.has(p.grup)) map.set(p.grup, []);
    map.get(p.grup).push(p);
  }
  for (const arr of map.values()) arr.sort((a, b) => compareStrings(a.id, b.id));
  return map;
}

/**
 * Sisa kuota = 1 dan grup berikut lebih besar: tambahkan 1 varian ke grup yang sudah
 * terpilih (menjaga ≥ 2 varian per grup); bila tidak bisa, ambil 1 dari grup ini.
 */
function pickOneExtra(state, shuffledGroups, variants) {
  const { byGrup, picked, pickedIds, seed } = state;
  for (const name of shuffledGroups) {
    const candidates = shuffleWithSeed(byGrup.get(name) ?? [], seed + hashSmall(name) + 5000);
    const extra = candidates.find((v) => !pickedIds.has(v.id));
    if (extra && picked.some((x) => x.grup === name)) return extra;
  }
  return variants.find((v) => !pickedIds.has(v.id)) ?? null;
}

/** PRD §10 langkah 3: ambil grup utuh berurutan (acak ber-seed) sampai kuota terpenuhi. */
export function pickFromPool(pool, quota, seed, label) {
  const warnings = [];
  if (quota <= 0 || pool.length === 0) {
    if (quota > 0) warnings.push(`[catalog] pool ${label} kosong, kuota ${quota} tidak terpenuhi`);
    return { picked: [], warnings };
  }

  const byGrup = groupByGrup(pool);
  const shuffledGroups = shuffleWithSeed([...byGrup.keys()].sort(compareStrings), seed);
  const picked = [];
  const pickedIds = new Set();
  const take = (p) => {
    if (p && !pickedIds.has(p.id)) {
      picked.push(p);
      pickedIds.add(p.id);
    }
  };

  for (const g of shuffledGroups) {
    if (picked.length >= quota) break;
    const variants = shuffleWithSeed(byGrup.get(g), seed + hashSmall(g));
    const remaining = quota - picked.length;
    if (variants.length <= remaining) variants.forEach(take);
    else if (remaining === 1)
      take(pickOneExtra({ byGrup, picked, pickedIds, seed }, shuffledGroups, variants));
    else variants.slice(0, remaining).forEach(take);
  }

  if (picked.length < quota) {
    const leftovers = shuffleWithSeed(
      pool.filter((p) => !pickedIds.has(p.id)),
      seed + 99991,
    );
    for (const p of leftovers) {
      if (picked.length >= quota) break;
      take(p);
    }
  }
  if (picked.length < quota) {
    warnings.push(`[catalog] pool ${label} kurang: butuh ${quota}, dapat ${picked.length}`);
  }
  return { picked, warnings };
}
