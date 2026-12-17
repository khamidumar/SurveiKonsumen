<script setup>
import { Check, Copy } from '@lucide/vue';

import { Button } from '@/components/ui/button';
import { useClipboardCopy } from '@/composables/useClipboardCopy.js';

/** Keadaan setelah data diri tersimpan: stempel, kode lanjut, dan tombol ke survei. */
defineProps({ code: { type: String, required: true } });
const emit = defineEmits(['continue']);
const { copied, copy } = useClipboardCopy();
</script>

<template>
  <div class="flex justify-center px-4 pb-8 pt-3" aria-hidden="true">
    <span class="stamp-mark stamp-slam text-[clamp(32px,10vw,56px)]"> Data diri<br />lengkap </span>
  </div>

  <section class="stamp-paper" aria-labelledby="resume-title">
    <h1 class="stamp-title">Data diri</h1>
    <p
      class="mb-2 mt-4 flex items-center gap-1.5 text-sm font-semibold text-emerald-800"
      role="status"
      aria-live="polite"
    >
      <Check class="size-4" :stroke-width="2.5" aria-hidden="true" />
      Data tersimpan
    </p>
    <h2 id="resume-title" class="text-[1.0625rem] font-extrabold">Simpan kode lanjut Anda</h2>
    <p class="mt-1 text-sm text-muted-foreground">
      Pakai kode ini kalau ingin melanjutkan dari perangkat lain atau setelah halaman tertutup.
    </p>
    <div class="mt-4 flex items-center gap-2">
      <p
        class="flex min-h-12 min-w-0 flex-1 select-all items-center border-[3px] border-input bg-surface px-3 font-mono text-lg font-extrabold tracking-[0.08em] sm:text-xl sm:tracking-[0.12em]"
      >
        {{ code }}
      </p>
      <Button
        type="button"
        variant="outline"
        size="icon"
        class="size-12 shrink-0"
        aria-label="Salin kode lanjut"
        @click="copy(code)"
      >
        <Check v-if="copied" class="size-4" />
        <Copy v-else class="size-4" />
      </Button>
    </div>
    <p class="mt-2 min-h-5 text-xs text-muted-foreground" aria-live="polite">
      {{ copied ? 'Kode disalin.' : '' }}
    </p>
    <Button size="lg" class="mt-3 w-full" @click="emit('continue')">Lanjut ke survei</Button>
  </section>
</template>
