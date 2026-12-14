import {
  Eye,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  Package,
  Settings,
  Users,
} from '@lucide/vue';

/**
 * Data menu dipakai bersama oleh sidebar desktop dan menu bawah HP. `group` hanya
 * ditampilkan di sidebar lebar sebagai label pemisah (item pertama tiap grup).
 */
export const ADMIN_NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  {
    href: '/admin/soal',
    label: 'Soal',
    icon: ListChecks,
    group: 'Kelola',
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
  // Ikon lembar kerja: isi menu ini adalah unduhan Excel/CSV.
  { href: '/admin/ekspor', label: 'Data & Ekspor', icon: FileSpreadsheet },
  { href: '/admin/pratinjau', label: 'Pratinjau', icon: Eye },
  { href: '/admin/pengaturan', label: 'Pengaturan', icon: Settings, group: 'Sistem' },
  // Akun membuka Password saya; Akses admin (/admin/akun/akses) lewat tab di halaman itu.
  { href: '/admin/akun', label: 'Akun', icon: KeyRound },
];

/** Menu induk aktif bila path sama atau berada di bawahnya (Dashboard hanya persis). */
export function isNavActive(pathname, href) {
  return href === '/admin'
    ? pathname === '/admin'
    : pathname === href || pathname.startsWith(`${href}/`);
}

const RESPONDENT_HREFS = ['/admin/responden', '/admin/ekspor'];

/**
 * Menu bawah HP tetap 7 item agar tiap area sentuh ≥ 44 px pada layar 360 px:
 * Data & Ekspor masuk popup Responden.
 */
export const ADMIN_BOTTOM_NAV_ITEMS = ADMIN_NAV_ITEMS.filter((i) => i.href !== '/admin/ekspor').map(
  (item) =>
    item.href === '/admin/responden'
      ? {
          ...item,
          activeHrefs: RESPONDENT_HREFS,
          children: [
            { href: '/admin/responden', label: 'Daftar Responden' },
            { href: '/admin/ekspor', label: 'Data & Ekspor' },
          ],
        }
      : item,
);

/** Aktif bila salah satu halaman item (atau turunannya) sedang dibuka. */
export const isItemActive = (pathname, item) =>
  (item.activeHrefs ?? [item.href]).some((href) => isNavActive(pathname, href));
