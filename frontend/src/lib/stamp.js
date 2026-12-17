/**
 * Indeks halaman yang, setelah selesai, memunculkan stempel tengah survei. Dihitung dari
 * jumlah halaman yang berlaku (pengaturan admin), bukan angka tetap. -1 = tidak ada.
 */
export function halfwayPageIndex(pageCount) {
  return pageCount < 2 ? -1 : Math.floor(pageCount / 2) - 1;
}

const PREFIX = 'survei.stamp.';
const shownInMemory = new Set();

/** true hanya pada panggilan pertama untuk `key` di tab ini, termasuk setelah refresh. */
export function claimStamp(key) {
  if (shownInMemory.has(key)) return false;
  shownInMemory.add(key);
  try {
    if (window.sessionStorage.getItem(PREFIX + key) === '1') return false;
    window.sessionStorage.setItem(PREFIX + key, '1');
  } catch {
    // sessionStorage diblokir: cukup ingatan di memori.
  }
  return true;
}
