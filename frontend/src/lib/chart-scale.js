/** Skala dan kurva untuk grafik admin (fungsi murni, tanpa DOM). */

const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];

/**
 * Sumbu hitungan: hanya bilangan bulat, paling banyak 4 selang.
 * peak 5 -> max 6, ticks [0, 2, 4, 6]; peak 0 -> max 1, ticks [0, 1].
 */
export function niceTicks(peak) {
  const top = Math.max(1, Math.ceil(peak));
  const step = STEPS.find((s) => Math.ceil(top / s) <= 4) ?? STEPS[STEPS.length - 1];
  const max = Math.ceil(top / step) * step;
  const ticks = [];
  for (let v = 0; v <= max; v += step) ticks.push(v);
  return { max, ticks };
}

/**
 * Kurva kubik monoton (Fritsch-Carlson): melewati semua titik tanpa melewati batas atas/bawah
 * antar titik, jadi data nol tidak membuat kurva "tenggelam" di bawah sumbu.
 * @param {Array<[number, number]>} pts titik [x, y] dengan x menaik
 */
export function monotonePath(pts) {
  const n = pts.length;
  if (n === 0) return '';
  if (n < 3) return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  const dx = [];
  const slope = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1][0] - pts[i][0];
    slope[i] = (pts[i + 1][1] - pts[i][1]) / dx[i];
  }
  const tan = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    tan[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  }
  tan[n - 1] = slope[n - 2];
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    d += ` C${x0 + h},${y0 + tan[i] * h} ${x1 - h},${y1 - tan[i + 1] * h} ${x1},${y1}`;
  }
  return d;
}
