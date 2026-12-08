<script setup>
import { RouterLink } from 'vue-router';

import { STATUS_LABEL } from '@/components/admin/respondents/respondent-format.js';

defineProps({
  /** { total, items: [{ id, kode, status, durationSeconds, reasons[] }] } */
  quality: { type: Object, required: true },
  speederRatio: { type: Number, required: true },
});

const REASON_LABEL = {
  TOO_FAST: 'Terlalu cepat',
  ATTENTION_FAILED: 'Gagal cek perhatian',
  DUPLICATE: 'Perangkat ganda',
};

const minutes = (s) => (s === null ? null : `${Math.max(1, Math.round(s / 60))} menit`);
</script>

<template>
  <section class="rounded-xl border bg-card p-5 md:p-6" aria-labelledby="quality-title">
    <div class="flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="quality-title" class="text-base font-semibold">Perlu ditinjau</h2>
      <span v-if="quality.total > 0" class="text-xs text-muted-foreground">
        {{ quality.items.length }} terbaru dari {{ quality.total.toLocaleString('id-ID') }}
      </span>
    </div>
    <p class="mt-0.5 text-xs text-muted-foreground">
      "Terlalu cepat" = durasi kurang dari {{ Math.round(speederRatio * 100) }}% median responden
      selesai. Data tidak dihapus; tinjau lalu putuskan saat analisis.
    </p>

    <p
      v-if="quality.items.length === 0"
      class="mt-5 rounded-lg bg-muted px-4 py-6 text-center text-sm text-muted-foreground"
    >
      Belum ada responden yang perlu ditinjau.
    </p>
    <ul v-else class="mt-4 divide-y" data-testid="quality-list">
      <li v-for="row in quality.items" :key="row.id">
        <RouterLink
          :to="`/admin/responden/${row.id}`"
          class="-mx-2 flex min-h-touch flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md px-2 py-2.5 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span class="font-mono text-sm font-semibold">{{ row.kode }}</span>
          <span class="text-xs text-muted-foreground">
            {{ STATUS_LABEL[row.status] ?? row.status
            }}<template v-if="minutes(row.durationSeconds)"
              >, {{ minutes(row.durationSeconds) }}</template
            >
          </span>
          <span class="flex flex-wrap gap-1.5 sm:ml-auto">
            <span
              v-for="r in row.reasons"
              :key="r"
              class="rounded-md border px-2 py-0.5 text-xs font-medium"
            >
              {{ REASON_LABEL[r] ?? r }}
            </span>
          </span>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>
