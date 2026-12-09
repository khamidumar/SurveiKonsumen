<script setup>
import { Check, Copy } from '@lucide/vue';

import { useClipboardCopy } from '@/composables/useClipboardCopy.js';

const props = defineProps({ code: { type: String, required: true } });
const { copied, copy } = useClipboardCopy();
</script>

<template>
  <div
    class="flex shrink-0 items-center rounded-full border bg-surface pl-3 text-xs text-muted-foreground"
  >
    <span class="mr-1 hidden sm:inline">Kode lanjut</span>
    <span class="select-all font-mono font-semibold tracking-wider text-foreground">{{
      props.code
    }}</span>
    <!-- Ikon 16 px, tapi area sentuh 44 × 40 px. -->
    <button
      type="button"
      class="grid h-10 w-11 place-items-center rounded-full hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label="Salin kode lanjut"
      @click="copy(props.code)"
    >
      <Check v-if="copied" class="size-4" aria-hidden="true" />
      <Copy v-else class="size-4" aria-hidden="true" />
    </button>
    <span class="sr-only" aria-live="polite">{{ copied ? 'Kode disalin' : '' }}</span>
  </div>
</template>
