<script setup>
import { ChevronLeft, ChevronRight } from '@lucide/vue';
import { computed } from 'vue';

import { Button } from '@/components/ui/button';

import { GAP, pageItems, rangeLabel } from './pagination.js';

/**
 * Navigasi halaman tabel admin: rentang baris ("21-40 dari 245 responden") dan tombol angka.
 * Di HP (< 640 px) angka diganti "Hal 2/13" agar muat; panah tetap 44 px.
 */
const props = defineProps({
  page: { type: Number, required: true },
  pageSize: { type: Number, required: true },
  total: { type: Number, required: true },
  totalPages: { type: Number, required: true },
  /** Kata benda untuk rentang, mis. "responden". */
  unit: { type: String, required: true },
  /** Data halaman baru sedang dimuat: tombol dikunci agar klik tidak menumpuk. */
  busy: { type: Boolean, default: false },
});
const emit = defineEmits(['update:page']);

const label = computed(() =>
  rangeLabel({ page: props.page, pageSize: props.pageSize, total: props.total, unit: props.unit }),
);
const items = computed(() => pageItems(props.page, props.totalPages));
const go = (p) => {
  if (p >= 1 && p <= props.totalPages && p !== props.page) emit('update:page', p);
};
</script>

<template>
  <nav
    :aria-label="`Halaman ${unit}`"
    class="flex flex-wrap items-center justify-between gap-3 border-t p-3 text-sm"
  >
    <span class="text-muted-foreground" aria-live="polite">{{ label }}</span>
    <div class="flex items-center gap-2">
      <Button
        variant="outline"
        size="icon"
        aria-label="Halaman sebelumnya"
        :disabled="page <= 1 || busy"
        @click="go(page - 1)"
      >
        <ChevronLeft aria-hidden="true" />
      </Button>

      <span class="px-1 sm:hidden">Hal {{ page }}/{{ totalPages }}</span>
      <ul class="hidden items-center gap-2 sm:flex">
        <li v-for="(item, index) in items" :key="item === GAP ? `gap-${index}` : item">
          <span v-if="item === GAP" class="px-1 text-muted-foreground" aria-hidden="true">...</span>
          <Button
            v-else
            :variant="item === page ? 'default' : 'outline'"
            size="icon"
            class="w-auto min-w-11 px-2"
            :aria-label="`Halaman ${item}`"
            :aria-current="item === page ? 'page' : undefined"
            :disabled="busy"
            @click="go(item)"
          >
            {{ item }}
          </Button>
        </li>
      </ul>

      <Button
        variant="outline"
        size="icon"
        aria-label="Halaman berikutnya"
        :disabled="page >= totalPages || busy"
        @click="go(page + 1)"
      >
        <ChevronRight aria-hidden="true" />
      </Button>
    </div>
  </nav>
</template>
