import { onBeforeUnmount, onMounted } from 'vue';

/** Peringatan bawaan browser saat menutup/memuat ulang halaman (simulasi belanja). */
export function useBeforeUnload() {
  const handler = (event) => {
    event.preventDefault();
    event.returnValue = '';
  };
  onMounted(() => window.addEventListener('beforeunload', handler));
  onBeforeUnmount(() => window.removeEventListener('beforeunload', handler));
}
