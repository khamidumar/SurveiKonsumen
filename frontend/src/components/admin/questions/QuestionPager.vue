<script setup>
import { Button } from '@/components/ui/button';

/** Navigasi halaman daftar soal. Tampil hanya bila soal lebih dari satu halaman. */
defineProps({
  pager: { type: Object, required: true },
});
const emit = defineEmits(['go']);
</script>

<template>
  <nav
    v-if="pager.totalPages > 1"
    aria-label="Halaman daftar soal"
    class="flex flex-wrap items-center justify-between gap-3 text-sm"
  >
    <p class="text-muted-foreground" aria-live="polite">
      Menampilkan {{ pager.from }}–{{ pager.to }} dari {{ pager.total }} soal
    </p>
    <div class="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        class="min-h-11"
        :disabled="pager.page <= 1"
        @click="emit('go', pager.page - 1)"
      >
        Sebelumnya
      </Button>
      <span class="tabular-nums">Hal {{ pager.page }}/{{ pager.totalPages }}</span>
      <Button
        variant="outline"
        size="sm"
        class="min-h-11"
        :disabled="pager.page >= pager.totalPages"
        @click="emit('go', pager.page + 1)"
      >
        Berikutnya
      </Button>
    </div>
  </nav>
</template>
