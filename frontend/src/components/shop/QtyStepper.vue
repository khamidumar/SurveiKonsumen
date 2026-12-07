<script setup>
import { Minus, Plus } from '@lucide/vue';

import { Button } from '@/components/ui/button';

defineProps({
  qty: { type: Number, required: true },
  max: { type: Number, required: true },
  name: { type: String, required: true },
});
const emit = defineEmits(['change']);
</script>

<template>
  <div class="flex items-center gap-2">
    <Button
      type="button"
      variant="outline"
      size="icon"
      class="size-11"
      :aria-label="`Kurangi ${name}`"
      :disabled="qty <= 0"
      @click="emit('change', qty - 1)"
    >
      <Minus class="size-4" />
    </Button>
    <span class="min-w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
      {{ qty }}
    </span>
    <Button
      type="button"
      variant="outline"
      size="icon"
      class="size-11"
      :aria-label="`Tambah ${name}`"
      :disabled="qty >= max"
      @click="emit('change', qty + 1)"
    >
      <Plus class="size-4" />
    </Button>
  </div>
</template>
