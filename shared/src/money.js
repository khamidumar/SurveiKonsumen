/** Utilitas format uang. Semua nilai uang di aplikasi adalah integer Rupiah. */

/** Format integer Rupiah menjadi teks, mis. `1250000` -> `Rp 1.250.000`. */
export function formatRupiah(amount) {
  if (!Number.isFinite(amount) || !Number.isInteger(amount)) {
    throw new RangeError('Nilai uang harus berupa integer Rupiah.');
  }
  const sign = amount < 0 ? '-' : '';
  const digits = Math.abs(amount).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}Rp ${grouped}`;
}

/** Pastikan sebuah nilai adalah integer Rupiah yang aman (>= 0). */
export function isRupiah(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
