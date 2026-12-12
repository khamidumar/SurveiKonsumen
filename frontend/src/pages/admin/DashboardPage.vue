<script setup>
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { computed, ref } from 'vue';

import { getStats } from '@/api/admin/settings.js';
import DailyChart from '@/components/admin/dashboard/DailyChart.vue';
import ExportPanel from '@/components/admin/dashboard/ExportPanel.vue';
import FunnelPanel from '@/components/admin/dashboard/FunnelPanel.vue';
import ProfilePanel from '@/components/admin/dashboard/ProfilePanel.vue';
import QualityPanel from '@/components/admin/dashboard/QualityPanel.vue';
import ShoppingPanel from '@/components/admin/dashboard/ShoppingPanel.vue';
import { STATUS_CLASS, STATUS_LABEL } from '@/components/admin/respondents/respondent-format.js';
import ErrorState from '@/components/common/ErrorState.vue';
import AdminSkeleton from '@/components/admin/AdminSkeleton.vue';
import AnimatedNumber from '@/components/admin/AnimatedNumber.vue';
import { cn } from '@/lib/utils.js';

const days = ref(14);
const {
  data: stats,
  isPending,
  isPlaceholderData,
  error,
  refetch,
} = useQuery({
  queryKey: computed(() => ['admin-stats', days.value]),
  queryFn: () => getStats({ days: days.value }),
  placeholderData: keepPreviousData,
});

const total = computed(() => stats.value?.respondents.total ?? 0);
const completed = computed(() => stats.value?.respondents.completed ?? 0);
const percent = computed(() =>
  total.value === 0 ? 0 : Math.round((completed.value / total.value) * 100),
);
const durasi = computed(() =>
  stats.value?.averageDurationSeconds === null
    ? '-'
    : `${Math.round(stats.value.averageDurationSeconds / 60)} menit`,
);
const facts = computed(() => [
  ['Belum selesai', (total.value - completed.value).toLocaleString('id-ID')],
  ['Rata-rata durasi', durasi.value],
  ['Flag duplikat', stats.value.respondents.dupFlag.toLocaleString('id-ID')],
  ['Gagal cek perhatian', stats.value.respondents.attentionCheckFailed.toLocaleString('id-ID')],
]);
</script>

<template>
  <AdminSkeleton v-if="isPending" label="Memuat statistik..." variant="stat" />
  <ErrorState
    v-else-if="error || !stats"
    :message="error?.message ?? 'Data tidak tersedia.'"
    @retry="refetch()"
  />
  <div v-else class="space-y-6">
    <div class="rise flex flex-wrap items-center gap-3">
      <h1>Dashboard</h1>
      <span
        :class="
          cn(
            'rounded-md px-2.5 py-1 text-xs font-semibold',
            stats.surveyOpen ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive',
          )
        "
      >
        Survei {{ stats.surveyOpen ? 'dibuka' : 'ditutup' }}
      </span>
    </div>

    <section
      class="rise rounded-xl border bg-card p-5 md:p-6"
      style="--i: 1"
      aria-labelledby="progress-title"
    >
      <h2 id="progress-title" class="text-sm font-medium text-muted-foreground">
        Responden selesai
      </h2>
      <p class="mt-2 flex flex-wrap items-baseline gap-x-2">
        <span class="text-4xl font-bold tracking-tight">
          <AnimatedNumber :value="completed" />
        </span>
        <span class="text-muted-foreground">
          dari {{ total.toLocaleString('id-ID') }} responden ({{ percent }}%)
        </span>
      </p>
      <div class="mt-4 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div class="bar-grow h-full rounded-full bg-primary" :style="{ width: `${percent}%` }" />
      </div>

      <dl class="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t pt-5 lg:grid-cols-4">
        <div v-for="[label, value] in facts" :key="label">
          <dt class="text-xs text-muted-foreground">{{ label }}</dt>
          <dd class="mt-0.5 text-lg font-semibold">{{ value }}</dd>
        </div>
      </dl>

      <div class="mt-5 flex flex-wrap items-center gap-2 border-t pt-5">
        <span class="mr-1 text-xs text-muted-foreground">Per status</span>
        <span
          v-for="row in stats.respondents.byStatus"
          :key="row.status"
          :class="cn('rounded-md px-2 py-0.5 text-xs font-medium', STATUS_CLASS[row.status])"
        >
          {{ STATUS_LABEL[row.status] ?? row.status }}: {{ row.count.toLocaleString('id-ID') }}
        </span>
        <span v-if="stats.respondents.byStatus.length === 0" class="text-xs text-muted-foreground">
          Belum ada responden. Bagikan tautan survei untuk mulai mengumpulkan data.
        </span>
      </div>
    </section>

    <div class="rise grid gap-6 lg:grid-cols-2" style="--i: 2">
      <DailyChart v-model:days="days" :daily="stats.daily" :loading="isPlaceholderData" />
      <FunnelPanel :funnel="stats.funnel" />
    </div>

    <QualityPanel class="rise" style="--i: 3" :quality="stats.quality" :speeder-ratio="stats.speederRatio" />

    <ProfilePanel class="rise" style="--i: 4" />

    <ShoppingPanel class="rise" style="--i: 5" />

    <ExportPanel class="rise" style="--i: 6" />
  </div>
</template>
