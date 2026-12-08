<script setup>
import { computed } from 'vue';

const props = defineProps({
  pageNumber: { type: Number, required: true },
  pageCount: { type: Number, required: true },
  answered: { type: Number, required: true },
  total: { type: Number, required: true },
});
const pct = computed(() =>
  props.total > 0 ? Math.round((props.answered / props.total) * 100) : 0,
);
</script>

<template>
  <div
    class="sticky top-[57px] z-10 -mx-4 border-b bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/85"
  >
    <div class="flex items-center justify-between gap-3 text-sm">
      <p class="font-medium" aria-live="polite">Halaman {{ pageNumber }} dari {{ pageCount }}</p>
      <p class="text-muted-foreground">{{ answered }} dari {{ total }} soal terjawab</p>
    </div>
    <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
      <div
        class="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
        :style="{ width: `${pct}%` }"
      />
    </div>
  </div>
</template>
