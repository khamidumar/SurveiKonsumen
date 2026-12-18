<script setup>
import AdminSkeleton from '@/components/admin/AdminSkeleton.vue';
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { computed, ref, watch } from 'vue';
import { vReveal } from '@/directives/reveal.js';

import { listRespondents } from '@/api/admin/respondents.js';
import CloseUnfinishedDialog from '@/components/admin/respondents/CloseUnfinishedDialog.vue';
import DeleteRespondentsDialog from '@/components/admin/respondents/DeleteRespondentsDialog.vue';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import RespondentFilters from '@/components/admin/respondents/RespondentFilters.vue';
import RespondentTable from '@/components/admin/respondents/RespondentTable.vue';
import {
  emptyRespondentFilters,
  keepVisible,
  nextSort,
  respondentQuery,
} from '@/components/admin/respondents/respondent-format.js';
import ErrorState from '@/components/common/ErrorState.vue';
import { Button } from '@/components/ui/button';
import { useAutoApply } from '@/composables/useAutoApply.js';

const filters = ref(emptyRespondentFilters());
const applied = ref(respondentQuery(filters.value, 1));
const { data, isPending, isFetching, isPlaceholderData, error, refetch } = useQuery({
  queryKey: computed(() => ['admin-respondents', applied.value]),
  queryFn: () => listRespondents(applied.value),
  placeholderData: keepPreviousData,
});

const items = computed(() => data.value?.items ?? []);
const page = computed(() => applied.value.page);
const total = computed(() => data.value?.pagination.total ?? 0);
const totalPages = computed(() => data.value?.pagination.totalPages ?? 1);
const pageSize = computed(() => data.value?.pagination.pageSize ?? 20);

// Dari respons, bukan `applied`, agar nomor cocok dengan baris yang sedang tampil.
const startNumber = computed(() => {
  const p = data.value?.pagination;
  return p ? (p.page - 1) * p.pageSize + 1 : 1;
});

const selected = ref([]);
const deleteOpen = ref(false);
const closeOpen = ref(false);
const unfinishedCount = computed(() => data.value?.unfinishedCount ?? 0);
// Pilihan hanya berlaku untuk halaman, filter, dan sortir yang sedang tampil.
watch(applied, () => (selected.value = []));
// Data bisa berganti sendiri (auto-refresh): baris yang hilang dari tampilan tidak tetap terpilih.
watch(items, (list) => (selected.value = keepVisible(selected.value, list)));
const deleteTargets = computed(() =>
  items.value
    .filter((r) => selected.value.includes(r.id))
    .map((r) => ({ id: r.id, label: r.idResponden })),
);

const applyFilters = useAutoApply(
  filters,
  ['q', 'status', 'gender', 'dateFrom', 'dateTo'],
  () => (applied.value = respondentQuery(filters.value, 1)),
);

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
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold tracking-tight">Data Responden</h1>
        <p class="max-w-3xl text-sm text-muted-foreground">
          Pantau progres responden dan buka detail jawaban, katalog, transaksi, serta log perilaku.
        </p>
      </div>
      <Button
        v-if="data"
        variant="outline"
        class="min-h-11"
        :disabled="unfinishedCount === 0"
        @click="closeOpen = true"
      >
        {{
          unfinishedCount > 0
            ? `Selesaikan semua (${unfinishedCount})`
            : 'Tidak ada yang perlu diselesaikan'
        }}
      </Button>
    </div>

    <RespondentFilters v-model="filters" @reset="resetFilters" />

    <div
      v-if="selected.length > 0"
      class="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 text-sm"
      data-testid="selection-bar"
    >
      <span aria-live="polite" class="font-medium">{{ selected.length }} dipilih</span>
      <Button variant="destructive" class="min-h-11" @click="deleteOpen = true">
        Hapus terpilih
      </Button>
      <Button variant="ghost" class="min-h-11" @click="selected = []">Batal pilih</Button>
    </div>

    <div v-reveal class="rounded-xl border bg-card">
      <div class="stale-fade" :aria-busy="isPlaceholderData ? 'true' : 'false'">
        <AdminSkeleton v-if="isPending" label="Memuat responden..." variant="table" :rows="6" />
        <ErrorState
          v-else-if="error && !data"
          class="p-6 text-sm"
          title="Daftar responden belum bisa dimuat"
          :message="error.message ?? 'Server tidak menjawab.'"
          @retry="refetch()"
        />
        <p v-else-if="items.length === 0" class="p-6 text-sm text-muted-foreground">
          Tidak ada responden yang cocok dengan filter ini.
        </p>
        <RespondentTable
          v-else
          v-model:selected="selected"
          :items="items"
          :sort="applied.sort"
          :order="applied.order"
          :start-number="startNumber"
          @sort="toggleSort"
        />
      </div>
      <AdminPagination
        v-if="total > 0"
        :page="page"
        :page-size="pageSize"
        :total="total"
        :total-pages="totalPages"
        unit="responden"
        :busy="isFetching"
        @update:page="goTo"
      />
    </div>
    <CloseUnfinishedDialog v-model:open="closeOpen" :count="unfinishedCount" />
    <DeleteRespondentsDialog
      v-model:open="deleteOpen"
      :targets="deleteTargets"
      @deleted="selected = []"
    />
  </div>
</template>
