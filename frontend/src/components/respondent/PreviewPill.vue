<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';

import { stopPreview } from '@/api/respondent.js';

/**
 * Penanda pratinjau di tepi kiri (FR-A-53). Di bawah 1024 px hanya strip 14 px agar tidak
 * menutupi konten (konten responden mulai paling dekat x = 16 px); ketuk strip untuk membuka
 * panel berisi tombol keluar. Di layar lebar tab selalu terbuka.
 */
const open = ref(false);
const leaving = ref(false);
const error = ref('');

async function leave() {
  leaving.value = true;
  error.value = '';
  try {
    await stopPreview();
    window.location.assign('/admin/pratinjau');
  } catch {
    error.value = 'Gagal keluar. Coba lagi.';
    leaving.value = false;
  }
}

const onKey = (e) => {
  if (e.key === 'Escape') open.value = false;
};
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <aside
    class="fixed left-0 top-1/2 z-50 flex -translate-y-1/2 items-stretch"
    aria-label="Mode pratinjau admin"
    data-testid="preview-pill"
  >
    <button
      type="button"
      class="h-28 w-3.5 rounded-r-md bg-foreground text-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:hidden"
      :aria-expanded="open"
      aria-controls="preview-panel"
      aria-label="Mode pratinjau: buka menu"
      data-testid="preview-strip"
      @click="open = !open"
    ></button>
    <div
      id="preview-panel"
      class="flex-col items-center gap-2 rounded-r-lg bg-foreground px-2 py-3 text-background shadow-md lg:flex"
      :class="open ? 'flex' : 'hidden'"
    >
      <span class="rotate-180 text-xs font-semibold [writing-mode:vertical-rl]">Pratinjau</span>
      <button
        type="button"
        class="min-h-11 min-w-11 rounded-md bg-background px-2 text-xs font-medium text-foreground hover:bg-background/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:bg-background/70 disabled:cursor-not-allowed disabled:opacity-60"
        :disabled="leaving"
        data-testid="preview-exit"
        @click="leave"
      >
        {{ leaving ? '...' : 'Keluar' }}
        <span class="sr-only">pratinjau</span>
      </button>
      <p v-if="error" class="max-w-20 text-center text-xs" role="alert">{{ error }}</p>
    </div>
  </aside>
</template>
