import { beforeEach, describe, expect, it, vi } from 'vitest';

import { halfwayPageIndex } from './stamp.js';

describe('halfwayPageIndex', () => {
  it.each([
    [0, -1],
    [1, -1],
    [2, 0],
    [3, 0],
    [6, 2],
    [9, 3],
    [12, 5],
  ])('%i halaman -> indeks %i', (pages, expected) => {
    expect(halfwayPageIndex(pages)).toBe(expected);
  });
});

describe('claimStamp', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.resetModules();
  });

  it('hanya berhasil sekali per kunci', async () => {
    const { claimStamp } = await import('./stamp.js');
    expect(claimStamp('a')).toBe(true);
    expect(claimStamp('a')).toBe(false);
    expect(claimStamp('b')).toBe(true);
  });

  it('tetap ingat setelah modul dimuat ulang (refresh halaman)', async () => {
    const first = await import('./stamp.js');
    expect(first.claimStamp('a')).toBe(true);
    vi.resetModules();
    const second = await import('./stamp.js');
    expect(second.claimStamp('a')).toBe(false);
  });
});
