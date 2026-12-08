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
  <div
    class="sticky bottom-0 -mx-4 border-t bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/85"
  >
    <div class="flex items-center justify-between gap-3">
      <Button
        type="button"
        variant="outline"
        size="lg"
        class="min-h-11"
        :disabled="!canGoBack || submitting"
        @click="emit('back')"
      >
        Kembali
      </Button>
      <Button
        v-if="!isLast"
        type="button"
        size="lg"
        class="min-h-11 flex-1 sm:flex-none"
        @click="emit('next')"
      >
        Lanjut
      </Button>
      <Button
        v-else
        type="button"
        size="lg"
        class="min-h-11 flex-1 sm:flex-none"
        :disabled="submitting"
        @click="emit('submit')"
      >
        {{ submitting ? 'Mengirim...' : 'Lanjut ke simulasi belanja' }}
      </Button>
    </div>
  </div>
</template>
