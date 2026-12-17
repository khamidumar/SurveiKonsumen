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
  <div
    class="sticky top-14 z-20 -mx-1.5 mt-4 border-b-[3px] bg-background px-2.5 py-2.5 min-[480px]:-mx-4 min-[480px]:px-4 min-[600px]:-mx-7 min-[600px]:px-7"
  >
    <div class="flex items-center justify-between gap-3 text-sm">
      <p class="font-extrabold" aria-live="polite">Halaman {{ pageNumber }} dari {{ pageCount }}</p>
      <p class="tabular-nums text-muted-foreground">
        {{ answered }} dari {{ total }} soal terjawab
      </p>
    </div>
    <div class="mt-1.5 h-3 w-full overflow-hidden border-[3px] bg-background" aria-hidden="true">
      <div
        class="h-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
        :style="{ width: `${pct}%` }"
      />
    </div>
  </div>
</template>
