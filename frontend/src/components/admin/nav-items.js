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
 * Data menu dipakai bersama oleh sidebar desktop dan sheet menu HP. `group` hanya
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

/**
 * Menu HP: satu tombol Menu yang membuka sheet berisi semua tujuan, dikelompokkan. Dashboard ikut
 * di sheet karena tidak ada bar bawah lagi. Item bersub-halaman (Soal, Produk) dibuka dua langkah.
 * Setiap item di ADMIN_NAV_ITEMS wajib muncul tepat sekali (dijaga nav-items.test.js).
 */
const MENU_GROUP_HREFS = [
  ['Utama', ['/admin']],
  ['Kelola', ['/admin/soal', '/admin/produk']],
  ['Data', ['/admin/responden', '/admin/ekspor']],
  ['Sistem', ['/admin/pratinjau', '/admin/pengaturan', '/admin/akun']],
];
export const ADMIN_MENU_GROUPS = MENU_GROUP_HREFS.map(([label, hrefs]) => ({
  label,
  items: hrefs.map((href) => ADMIN_NAV_ITEMS.find((item) => item.href === href)),
}));

/** Semua halaman yang bisa dituju: item tanpa sub-halaman, dan tiap sub-halaman (dengan induknya). */
const MENU_PAGES = ADMIN_NAV_ITEMS.flatMap((item) =>
  item.children
    ? item.children.map((child) => ({ ...child, parent: item.label }))
    : [{ href: item.href, label: item.label }],
);

/**
 * Halaman menu yang sedang dibuka untuk sebuah path. Cocok persis lebih diutamakan; halaman anak
 * yang tidak ada di menu (mis. /admin/soal/12) jatuh ke halaman terpanjang yang menjadi induknya.
 * Null bila path bukan bagian menu.
 */
export function findNavPage(pathname) {
  const exact = MENU_PAGES.find((page) => page.href === pathname);
  if (exact) return exact;
  const parents = MENU_PAGES.filter((page) => isNavActive(pathname, page.href));
  return parents.sort((a, b) => b.href.length - a.href.length)[0] ?? null;
}

/** Daftar "terakhir dibuka": yang terbaru di depan, tanpa duplikat, paling banyak `max`. */
export function pushRecent(list, page, max = 4) {
  return [page, ...list.filter((p) => p.href !== page.href)].slice(0, max);
}
