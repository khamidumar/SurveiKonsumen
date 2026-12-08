import { Eye, KeyRound, LayoutDashboard, ListChecks, Package, Settings, Users } from '@lucide/vue';

/** Data menu dipakai bersama oleh sidebar desktop dan menu bawah HP. */
export const ADMIN_NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  {
    href: '/admin/soal',
    label: 'Soal',
    icon: ListChecks,
    children: [
      { href: '/admin/soal', label: 'Daftar Soal' },
      { href: '/admin/soal/impor', label: 'Impor Soal' },
      { href: '/admin/soal/gambar-massal', label: 'Gambar Massal' },
    ],
  },
  {
    href: '/admin/produk',
    label: 'Produk',
    icon: Package,
    children: [
      { href: '/admin/produk', label: 'Daftar Produk' },
      { href: '/admin/produk/impor', label: 'Impor Produk' },
      { href: '/admin/produk/foto-massal', label: 'Foto Massal' },
    ],
  },
  { href: '/admin/responden', label: 'Responden', icon: Users },
  { href: '/admin/pratinjau', label: 'Pratinjau', icon: Eye },
  { href: '/admin/pengaturan', label: 'Pengaturan', icon: Settings },
  {
    href: '/admin/akun',
    label: 'Akun',
    icon: KeyRound,
    children: [{ href: '/admin/akun', label: 'Ganti Password' }],
    withLogout: true,
  },
];

/** Menu induk aktif bila path sama atau berada di bawahnya (Dashboard hanya persis). */
export function isNavActive(pathname, href) {
  return href === '/admin'
    ? pathname === '/admin'
    : pathname === href || pathname.startsWith(`${href}/`);
}
