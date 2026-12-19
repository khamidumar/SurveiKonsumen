import { describe, expect, it } from 'vitest';

import {
  ADMIN_MENU_GROUPS,
  ADMIN_NAV_ITEMS,
  findNavPage,
  isNavActive,
  pushRecent,
} from './nav-items.js';

describe('ADMIN_MENU_GROUPS', () => {
  it('memuat setiap item menu tepat sekali dan tidak ada yang kosong', () => {
    const hrefs = ADMIN_MENU_GROUPS.flatMap((g) => g.items.map((i) => i?.href));
    expect(hrefs).not.toContain(undefined);
    expect([...hrefs].sort()).toEqual(ADMIN_NAV_ITEMS.map((i) => i.href).sort());
  });

  it('memberi ikon pada setiap item', () => {
    for (const group of ADMIN_MENU_GROUPS) {
      for (const item of group.items) expect(item.icon, item.label).toBeTruthy();
    }
  });
});

describe('isNavActive', () => {
  it('Dashboard hanya aktif di path persis, menu lain juga di turunannya', () => {
    expect(isNavActive('/admin', '/admin')).toBe(true);
    expect(isNavActive('/admin/soal', '/admin')).toBe(false);
    expect(isNavActive('/admin/soal/impor', '/admin/soal')).toBe(true);
    expect(isNavActive('/admin/soalx', '/admin/soal')).toBe(false);
  });
});

describe('findNavPage', () => {
  it('mengenali halaman utama dan sub-halaman dengan induknya', () => {
    expect(findNavPage('/admin')).toMatchObject({ href: '/admin', label: 'Dashboard' });
    expect(findNavPage('/admin/soal/impor')).toMatchObject({
      label: 'Impor Soal',
      parent: 'Soal',
    });
    expect(findNavPage('/admin/ekspor')).toMatchObject({ label: 'Data & Ekspor' });
  });

  it('halaman turunan yang tidak ada di menu jatuh ke induk terpanjang', () => {
    expect(findNavPage('/admin/soal/12')).toMatchObject({ label: 'Daftar Soal' });
    expect(findNavPage('/admin/akun/akses')).toMatchObject({ label: 'Akun' });
  });

  it('mengembalikan null untuk path di luar menu', () => {
    expect(findNavPage('/admin/login')).toBeNull();
    expect(findNavPage('/survei')).toBeNull();
  });
});

describe('pushRecent', () => {
  const page = (href) => ({ href, label: href });

  it('menaruh yang terbaru di depan dan membuang duplikat', () => {
    let list = [];
    list = pushRecent(list, page('/a'));
    list = pushRecent(list, page('/b'));
    list = pushRecent(list, page('/a'));
    expect(list.map((p) => p.href)).toEqual(['/a', '/b']);
  });

  it('membatasi jumlah dan tidak mengubah daftar asli', () => {
    const base = ['/1', '/2', '/3', '/4'].map(page);
    const next = pushRecent(base, page('/5'), 4);
    expect(next.map((p) => p.href)).toEqual(['/5', '/1', '/2', '/3']);
    expect(base).toHaveLength(4);
  });
});
