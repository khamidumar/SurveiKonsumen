/**
 * Daftar responden admin tampil sebagai tabel (>= 1024 px) atau kartu (di bawahnya). Locator ini
 * bekerja untuk keduanya: satu baris/kartu per responden.
 */
export const respondentRows = (page) =>
  page.locator('tbody tr, ul[aria-label="Daftar responden"] > li');

export const respondentRow = (page, nama) => respondentRows(page).filter({ hasText: nama });
