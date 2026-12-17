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
    class="sticky bottom-0 z-20 -mx-1.5 -mb-6 mt-5 border-t-[3px] bg-background px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 min-[480px]:-mx-4 min-[480px]:px-4 min-[600px]:-mx-7 min-[600px]:-mb-7 min-[600px]:px-7"
  >
    <div class="flex items-center justify-between gap-2 min-[480px]:gap-3">
      <Button
        type="button"
        variant="outline"
        class="h-auto min-h-12 px-3 text-xs !tracking-normal min-[480px]:px-5"
        :disabled="!canGoBack || submitting"
        @click="emit('back')"
      >
        Kembali
      </Button>
      <Button
        v-if="!isLast"
        type="button"
        class="h-auto min-h-12 flex-1 whitespace-normal px-2 text-xs !tracking-wide sm:min-w-48 sm:flex-none sm:px-6"
        @click="emit('next')"
      >
        Halaman berikutnya
      </Button>
      <Button
        v-else
        type="button"
        class="h-auto min-h-12 flex-1 whitespace-normal px-2 text-xs !tracking-wide sm:min-w-48 sm:flex-none sm:px-6"
        :disabled="submitting"
        @click="emit('submit')"
      >
        {{ submitting ? 'Mengirim...' : 'Lanjut ke simulasi belanja' }}
      </Button>
    </div>
  </div>
</template>
