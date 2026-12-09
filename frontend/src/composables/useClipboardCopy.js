import { onBeforeUnmount, ref } from 'vue';
import { toast } from 'vue-sonner';

export const COPY_FAILED_MESSAGE = 'Tidak bisa menyalin otomatis. Sentuh kodenya lalu pilih Salin.';

/**
 * Cadangan untuk konteks tidak aman (mis. situs dibuka lewat http://IP di HP): Clipboard API
 * tidak tersedia di sana, jadi pilih teks di textarea sementara lalu `execCommand('copy')`.
 */
function copyWithSelection(text) {
  const previous = document.activeElement;
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.setAttribute('aria-hidden', 'true');
  // 16 px mencegah iOS memperbesar layar; di luar layar agar tidak terlihat berkedip.
  area.style.cssText = 'position:fixed;top:0;left:-9999px;font-size:16px;opacity:0;';
  document.body.appendChild(area);
  try {
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length); // iOS Safari
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
    if (previous instanceof HTMLElement) previous.focus();
  }
}

async function writeToClipboard(text) {
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // ditolak izin/fokus: coba jalur cadangan
    }
  }
  return copyWithSelection(text);
}

/** Salin teks ke clipboard; `copied` true selama 2 detik, `failed` true bila semua jalur gagal. */
export function useClipboardCopy() {
  const copied = ref(false);
  const failed = ref(false);
  let timer = null;

  async function copy(text) {
    const ok = await writeToClipboard(text);
    failed.value = !ok;
    if (!ok) {
      copied.value = false;
      toast.error(COPY_FAILED_MESSAGE, { id: 'copy-failed' });
      return false;
    }
    copied.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      copied.value = false;
    }, 2000);
    return true;
  }

  onBeforeUnmount(() => clearTimeout(timer));
  return { copied, failed, copy };
}
