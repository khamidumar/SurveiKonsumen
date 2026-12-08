<script setup>
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { computed, ref } from 'vue';

import { listRespondents } from '@/api/admin/respondents.js';
import RespondentFilters from '@/components/admin/respondents/RespondentFilters.vue';
import RespondentTable from '@/components/admin/respondents/RespondentTable.vue';
import {
  emptyRespondentFilters,
  nextSort,
  respondentQuery,
} from '@/components/admin/respondents/respondent-format.js';
import { Button } from '@/components/ui/button';

const filters = ref(emptyRespondentFilters());
const applied = ref(respondentQuery(filters.value, 1));
const { data, isPending, isFetching, error } = useQuery({
  queryKey: computed(() => ['admin-respondents', applied.value]),
  queryFn: () => listRespondents(applied.value),
  placeholderData: keepPreviousData,
});

const items = computed(() => data.value?.items ?? []);
const page = computed(() => applied.value.page);
const total = computed(() => data.value?.pagination.total ?? 0);
const totalPages = computed(() => data.value?.pagination.totalPages ?? 1);

const applyFilters = () => (applied.value = respondentQuery(filters.value, 1));
function resetFilters() {
  filters.value = emptyRespondentFilters();
  applyFilters();
}
function toggleSort(field) {
  Object.assign(filters.value, nextSort(filters.value, field));
  applyFilters();
}
const goTo = (p) => (applied.value = { ...applied.value, page: p });
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold tracking-tight">Data Responden</h1>
      <p class="text-sm text-muted-foreground">
        Pantau progres responden dan buka detail jawaban, katalog, transaksi, serta log perilaku.
      </p>
    </div>

    <RespondentFilters v-model="filters" @apply="applyFilters" @reset="resetFilters" />

    <div
      v-if="error"
      class="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
      role="alert"
    >
      {{ error.message ?? 'Gagal memuat responden.' }}
    </div>

    <div class="rounded-2xl border bg-card shadow-sm">
      <p v-if="isPending" class="p-6 text-sm text-muted-foreground" role="status">
        Memuat responden...
      </p>
      <p v-else-if="items.length === 0" class="p-6 text-sm text-muted-foreground">
        Tidak ada responden yang cocok dengan filter ini.
      </p>
      <RespondentTable
        v-else
        :items="items"
        :sort="applied.sort"
        :order="applied.order"
        @sort="toggleSort"
      />
      <div class="flex flex-wrap items-center justify-between gap-3 border-t p-3 text-sm">
        <span class="text-muted-foreground">Total: {{ total }}</span>
        <div class="flex items-center gap-2">
          <Button
            variant="outline"
            class="min-h-11"
            :disabled="page <= 1 || isFetching"
            @click="goTo(page - 1)"
          >
            Sebelumnya
          </Button>
          <span>Hal {{ page }}/{{ totalPages }}</span>
          <Button
            variant="outline"
            class="min-h-11"
            :disabled="page >= totalPages || isFetching"
            @click="goTo(page + 1)"
          >
            Berikutnya
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>
