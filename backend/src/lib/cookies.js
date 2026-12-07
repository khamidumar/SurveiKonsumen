/** Opsi hapus cookie harus cocok dengan path saat dibuat. */
export function clearCookie(res, name, path = '/') {
  res.clearCookie(name, { path });
}
