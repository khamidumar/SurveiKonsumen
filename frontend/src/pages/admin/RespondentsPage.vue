<script setup>
import AdminSkeleton from '@/components/admin/AdminSkeleton.vue';
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { computed, ref, watch } from 'vue';
import { vReveal } from '@/directives/reveal.js';

import { listRespondents } from '@/api/admin/respondents.js';
import DeleteRespondentsDialog from '@/components/admin/respondents/DeleteRespondentsDialog.vue';
import RespondentFilters from '@/components/admin/respondents/RespondentFilters.vue';
import RespondentTable from '@/components/admin/respondents/RespondentTable.vue';
import {
  emptyRespondentFilters,
  keepVisible,
  nextSort,
  respondentQuery,
} from '@/components/admin/respondents/respondent-format.js';
import { Button } from '@/components/ui/button';
import { useAutoApply } from '@/composables/useAutoApply.js';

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

// Dari respons, bukan `applied`, agar nomor cocok dengan baris yang sedang tampil.
const startNumber = computed(() => {
  const p = data.value?.pagination;
  return p ? (p.page - 1) * p.pageSize + 1 : 1;
});

const selected = ref([]);
const deleteOpen = ref(false);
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
    <div>
      <h1 class="text-2xl font-bold tracking-tight">Data Responden</h1>
      <p class="max-w-3xl text-sm text-muted-foreground">
        Pantau progres responden dan buka detail jawaban, katalog, transaksi, serta log perilaku.
      </p>
    </div>

    <RespondentFilters v-model="filters" @reset="resetFilters" />

    <div
      v-if="error"
      class="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
      role="alert"
    >
      {{ error.message ?? 'Gagal memuat responden.' }}
    </div>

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
      <AdminSkeleton v-if="isPending" label="Memuat responden..." variant="table" :rows="6" />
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
    <DeleteRespondentsDialog
      v-model:open="deleteOpen"
      :targets="deleteTargets"
      @deleted="selected = []"
    />
  </div>
</template>
