import { ref } from 'vue';

/**
 * Alur impor dua langkah: pratinjau file → commit token. Server menyimpan hasil pratinjau;
 * klien hanya menampilkan dan mengirim token kembali.
 */
export function useImportFlow({ preview, commit, successMessage }) {
  const file = ref(null);
  const fileInputKey = ref(0);
  const previewing = ref(false);
  const committing = ref(false);
  const error = ref(null);
  const notice = ref(null);
  const result = ref(null);

  async function runPreview() {
    if (!file.value) {
      error.value = 'Pilih file Excel/CSV terlebih dahulu.';
      return;
    }
    previewing.value = true;
    error.value = null;
    notice.value = null;
    result.value = null;
    try {
      result.value = await preview(file.value);
      notice.value = 'Pratinjau berhasil dimuat. Periksa data di bawah sebelum menyimpan.';
    } catch (err) {
      error.value = err.message ?? 'Gagal pratinjau.';
    } finally {
      previewing.value = false;
    }
  }

  async function runCommit(mode) {
    if (!result.value?.importToken) return;
    committing.value = true;
    error.value = null;
    notice.value = null;
    try {
      const data = await commit(result.value.importToken, mode);
      notice.value = successMessage(data);
      result.value = null;
      file.value = null;
      fileInputKey.value += 1;
    } catch (err) {
      error.value = err.message ?? 'Gagal commit.';
    } finally {
      committing.value = false;
    }
  }

  return {
    file,
    fileInputKey,
    previewing,
    committing,
    error,
    notice,
    result,
    runPreview,
    runCommit,
  };
}
