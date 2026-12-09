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
  <!-- Menempel tepat di bawah header responden (h-14). -->
  <div class="sticky top-14 z-20 -mx-4 border-b bg-background px-4 py-2.5 sm:-mx-6 sm:px-6">
    <div class="flex items-center justify-between gap-3 text-sm">
      <p class="font-semibold" aria-live="polite">Halaman {{ pageNumber }} dari {{ pageCount }}</p>
      <p class="tabular-nums text-muted-foreground">
        {{ answered }} dari {{ total }} soal terjawab
      </p>
    </div>
    <div class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
      <div
        class="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
        :style="{ width: `${pct}%` }"
      />
    </div>
  </div>
</template>
