<script setup>
import { Button } from '@/components/ui/button';

defineProps({
  canGoBack: { type: Boolean, required: true },
  isLast: { type: Boolean, required: true },
  submitting: { type: Boolean, default: false },
});
const emit = defineEmits(['back', 'next', 'submit']);
</script>

<template>
  <!-- Bayangan tipis ke atas: bilah ini mengambang di atas soal saat digulir. -->
  <div
    class="sticky bottom-0 z-20 -mx-4 mt-4 border-t bg-background px-4 py-3 shadow-[0_-4px_12px_rgb(15_23_42/0.05)] sm:-mx-6 sm:px-6"
  >
    <div class="flex items-center justify-between gap-3">
      <Button
        type="button"
        variant="outline"
        :disabled="!canGoBack || submitting"
        @click="emit('back')"
      >
        Kembali
      </Button>
      <Button
        v-if="!isLast"
        type="button"
        class="flex-1 sm:min-w-48 sm:flex-none"
        @click="emit('next')"
      >
        Halaman berikutnya
      </Button>
      <Button
        v-else
        type="button"
        class="flex-1 sm:min-w-48 sm:flex-none"
        :disabled="submitting"
        @click="emit('submit')"
      >
        {{ submitting ? 'Mengirim...' : 'Lanjut ke simulasi belanja' }}
      </Button>
    </div>
  </div>
</template>
