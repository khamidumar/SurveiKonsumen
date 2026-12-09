import { describe, expect, it } from 'vitest';

import { paginate } from './paginate.js';

const list = (n) => Array.from({ length: n }, (_, i) => i + 1);

describe('paginate', () => {
  it('memecah 60 item menjadi 3 halaman berisi 20', () => {
    const p = paginate(list(60), 1, 20);
    expect(p).toMatchObject({ page: 1, totalPages: 3, total: 60, from: 1, to: 20, offset: 0 });
    expect(p.items).toHaveLength(20);
  });

  it('halaman 3 berisi item 41-60', () => {
    const p = paginate(list(60), 3, 20);
    expect(p.items[0]).toBe(41);
    expect(p.items.at(-1)).toBe(60);
    expect(p).toMatchObject({ from: 41, to: 60, offset: 40 });
  });

  it('45 item: halaman terakhir berisi sisa 5', () => {
    const p = paginate(list(45), 3, 20);
    expect(p.items).toHaveLength(5);
    expect(p).toMatchObject({ totalPages: 3, from: 41, to: 45 });
  });

  it('daftar kosong tetap satu halaman', () => {
    expect(paginate([], 1, 20)).toMatchObject({
      items: [],
      page: 1,
      totalPages: 1,
      total: 0,
      from: 0,
      to: 0,
    });
  });

  it('halaman di luar rentang dijepit', () => {
    expect(paginate(list(45), 99, 20).page).toBe(3);
    expect(paginate(list(45), 0, 20).page).toBe(1);
    expect(paginate(list(20), 2, 20).page).toBe(1);
  });
});
