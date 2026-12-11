import { onMounted, ref } from 'vue';

/**
 * Tujuan portal untuk dialog, sheet, dan daftar pilihan. Di halaman admin overlay masuk ke
 * #admin-root agar token `.theme-admin` ikut berlaku; di halaman lain tetap ke <body>.
 * Dicari setelah komponen terpasang karena saat setup #admin-root belum ada di dokumen.
 */
export function useOverlayTarget() {
  const target = ref('body');
  onMounted(() => {
    if (document.querySelector('#admin-root')) target.value = '#admin-root';
  });
  return target;
}
