<script setup>
import { Check, Copy } from '@lucide/vue';

import { Button } from '@/components/ui/button';
import { useClipboardCopy } from '@/composables/useClipboardCopy.js';

const props = defineProps({ code: { type: String, required: true } });
const { copied, copy } = useClipboardCopy();
</script>

<template>
  <div
    class="flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground shadow-sm"
  >
    <span class="hidden sm:inline">Kode lanjut:</span>
    <span class="font-mono font-semibold tracking-wider text-foreground">{{ props.code }}</span>
    <Button
      type="button"
      variant="ghost"
      size="icon"
      class="size-7"
      aria-label="Salin kode lanjut"
      @click="copy(props.code)"
    >
      <Check v-if="copied" class="size-3.5" />
      <Copy v-else class="size-3.5" />
    </Button>
    <span class="sr-only" aria-live="polite">{{ copied ? 'Kode disalin' : '' }}</span>
  </div>
</template>
