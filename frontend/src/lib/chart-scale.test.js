import { describe, expect, it } from 'vitest';

import { monotonePath, niceTicks } from './chart-scale.js';

describe('niceTicks', () => {
  it('selalu bilangan bulat dan dimulai dari 0', () => {
    for (const peak of [0, 1, 2, 3, 5, 7, 13, 40, 99, 250, 1234]) {
      const { max, ticks } = niceTicks(peak);
      expect(ticks[0]).toBe(0);
      expect(ticks.every(Number.isInteger)).toBe(true);
      expect(max).toBeGreaterThanOrEqual(peak);
      expect(ticks.at(-1)).toBe(max);
      expect(ticks.length).toBeLessThanOrEqual(5);
    }
  });

  it('data kecil tidak menghasilkan 2,5', () => {
    expect(niceTicks(5)).toEqual({ max: 6, ticks: [0, 2, 4, 6] });
    expect(niceTicks(0)).toEqual({ max: 1, ticks: [0, 1] });
    expect(niceTicks(4)).toEqual({ max: 4, ticks: [0, 1, 2, 3, 4] });
  });
});

describe('monotonePath', () => {
  it('kosong dan satu/dua titik tidak error', () => {
    expect(monotonePath([])).toBe('');
    expect(monotonePath([[0, 5]])).toBe('M0,5');
    expect(
      monotonePath([
        [0, 5],
        [10, 7],
      ]),
    ).toBe('M0,5 L10,7');
  });

  it('segmen datar tetap datar (tanpa overshoot)', () => {
    const d = monotonePath([
      [0, 100],
      [10, 100],
      [20, 100],
      [30, 40],
    ]);
    // Dua segmen pertama: semua kontrol bernilai y=100.
    const firstTwo = d.split('C').slice(1, 3).join(' ');
    expect(firstTwo.match(/,(\d+(\.\d+)?)/g).every((m) => m === ',100')).toBe(true);
  });
});
