<script setup>
import { useQuery } from '@tanstack/vue-query';
import { computed } from 'vue';

import { getStats } from '@/api/admin/settings.js';
import StatCard from '@/components/admin/StatCard.vue';
import ErrorState from '@/components/common/ErrorState.vue';
import LoadingState from '@/components/common/LoadingState.vue';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils.js';

const {
  data: stats,
  isPending,
  error,
  refetch,
} = useQuery({
  queryKey: ['admin-stats'],
  queryFn: getStats,
});

const byStatusTotal = computed(
  () => stats.value?.respondents.byStatus.reduce((sum, row) => sum + row.count, 0) ?? 0,
);
const durasi = computed(() =>
  stats.value?.averageDurationSeconds === null
    ? '-'
    : `${Math.round(stats.value.averageDurationSeconds / 60)} menit`,
);
</script>

<template>
  <LoadingState v-if="isPending" label="Memuat statistik..." />
  <ErrorState
    v-else-if="error || !stats"
    :message="error?.message ?? 'Data tidak tersedia.'"
    @retry="refetch()"
  />
  <div v-else class="space-y-6">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3">
        <h1 class="text-2xl font-bold tracking-tight">Dashboard</h1>
        <span
          :class="
            cn(
              'rounded-full px-3 py-1 text-xs font-medium',
              stats.surveyOpen
                ? 'bg-success/15 text-success'
                : 'bg-destructive/15 text-destructive',
            )
          "
        >
          Survei {{ stats.surveyOpen ? 'Buka' : 'Tutup' }}
        </span>
      </div>
      <a href="/api/admin/export?scope=all" :class="buttonVariants({ variant: 'neon' })">
        Ekspor Excel
      </a>
    </div>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label="Total responden" :value="stats.respondents.total" />
      <StatCard
        label="Belum selesai"
        :value="stats.respondents.total - stats.respondents.completed"
      />
      <StatCard label="Selesai" :value="stats.respondents.completed" />
      <StatCard label="Rata-rata durasi (dtk)" :value="durasi" />
    </div>

    <div class="rounded-2xl border bg-card p-5 shadow-sm">
      <h2 class="font-semibold">Status responden</h2>
      <p class="mt-2 text-sm text-muted-foreground">
        Total per status: {{ byStatusTotal }}. Flag duplikat: {{ stats.respondents.dupFlag }}. Gagal
        cek perhatian: {{ stats.respondents.attentionCheckFailed }}.
      </p>
      <div class="mt-4 flex flex-wrap gap-2">
        <span
          v-for="row in stats.respondents.byStatus"
          :key="row.status"
          class="rounded-full border px-3 py-1 text-xs"
        >
          {{ row.status }}: {{ row.count }}
        </span>
      </div>
    </div>
  </div>
</template>
