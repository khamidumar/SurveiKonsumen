import { onBeforeUnmount, ref } from 'vue';

/** Salin teks ke clipboard; `copied` true selama 2 detik. */
export function useClipboardCopy() {
  const copied = ref(false);
  let timer = null;

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      copied.value = true;
      clearTimeout(timer);
      timer = setTimeout(() => {
        copied.value = false;
      }, 2000);
    } catch {
      // pengguna bisa menyalin manual
    }
  }

  onBeforeUnmount(() => clearTimeout(timer));
  return { copied, copy };
}
