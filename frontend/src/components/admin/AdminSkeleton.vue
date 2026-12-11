<script setup>
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Kerangka pemuatan khusus admin. Tinggi meniru isi aslinya supaya tata letak tidak melompat
 * saat data tiba. Label tetap dibacakan pembaca layar lewat teks sr-only.
 */
defineProps({
  label: { type: String, default: 'Memuat...' },
  /** panel: judul + baris teks; table: baris tabel; stat: angka besar + bar. */
  variant: {
    type: String,
    default: 'panel',
    validator: (v) => ['panel', 'table', 'stat'].includes(v),
  },
  rows: { type: Number, default: 4 },
});
</script>

<template>
  <div role="status" aria-live="polite" class="space-y-3">
    <span class="sr-only">{{ label }}</span>

    <div v-if="variant === 'stat'" class="space-y-4" aria-hidden="true">
      <Skeleton class="h-4 w-36" />
      <Skeleton class="h-10 w-48" />
      <Skeleton class="h-2 w-full rounded-full" />
      <div class="grid grid-cols-2 gap-4 pt-3 lg:grid-cols-4">
        <div v-for="n in 4" :key="n" class="space-y-2">
          <Skeleton class="h-3 w-20" />
          <Skeleton class="h-6 w-16" />
        </div>
      </div>
    </div>

    <div v-else-if="variant === 'table'" class="divide-y" aria-hidden="true">
      <div v-for="n in rows" :key="n" class="flex items-center gap-4 px-4 py-3.5">
        <Skeleton class="h-4 w-1/4" />
        <Skeleton class="h-4 flex-1" />
        <Skeleton class="hidden h-4 w-20 sm:block" />
      </div>
    </div>

    <div v-else class="space-y-3" aria-hidden="true">
      <Skeleton class="h-5 w-40" />
      <Skeleton v-for="n in rows" :key="n" class="h-4" :class="n === rows ? 'w-2/3' : 'w-full'" />
    </div>
  </div>
</template>
