import { onBeforeUnmount, watch } from 'vue';

/**
 * Terapkan filter otomatis setelah nilai `keys` berubah. Jeda pendek agar tiap huruf tidak jadi
 * request. Mengembalikan fungsi "terapkan sekarang" (untuk Reset dan sortir).
 */
export function useAutoApply(filters, keys, apply, delay = 300) {
  let timer;
  function applyNow() {
    clearTimeout(timer);
    apply();
  }
  watch(
    keys.map((key) => () => filters.value[key]),
    () => {
      clearTimeout(timer);
      timer = setTimeout(applyNow, delay);
    },
  );
  onBeforeUnmount(() => clearTimeout(timer));
  return applyNow;
}
