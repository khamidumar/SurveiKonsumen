<script setup>
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { computed, ref, watch } from 'vue';

import { listDataRespondents } from '@/api/admin/respondents.js';
import AdminSkeleton from '@/components/admin/AdminSkeleton.vue';
import DataExportActions from '@/components/admin/data-export/DataExportActions.vue';
import DataFilters from '@/components/admin/data-export/DataFilters.vue';
import DataTable from '@/components/admin/data-export/DataTable.vue';
import { dataQuery, emptyDataFilters } from '@/components/admin/data-export/data-filters.js';
import ErrorState from '@/components/common/ErrorState.vue';
import { Button } from '@/components/ui/button';

const PAGE_SIZE = 20;
const filters = ref(emptyDataFilters());
const page = ref(1);
// Filter langsung berlaku (tanpa tombol terapkan); ganti filter = kembali ke halaman 1.
watch(filters, () => (page.value = 1), { deep: true });

const rangeInvalid = computed(
  () =>
    Boolean(filters.value.dateFrom && filters.value.dateTo) &&
    filters.value.dateFrom > filters.value.dateTo,
);
const params = computed(() => ({
  ...dataQuery(filters.value),
  page: page.value,
  pageSize: PAGE_SIZE,
}));

const { data, isPending, isFetching, error, refetch } = useQuery({
  queryKey: computed(() => ['admin-data-export', params.value]),
  queryFn: () => listDataRespondents(params.value),
  placeholderData: keepPreviousData,
  enabled: computed(() => !rangeInvalid.value),
});

const items = computed(() => data.value?.items ?? []);
const total = computed(() => data.value?.pagination.total ?? 0);
const totalPages = computed(() => data.value?.pagination.totalPages ?? 1);
const startNumber = computed(() => {
  const p = data.value?.pagination;
  return p ? (p.page - 1) * p.pageSize + 1 : 1;
});
const exportDisabled = computed(
  () => rangeInvalid.value || isPending.value || isFetching.value || total.value === 0,
);
const resetFilters = () => (filters.value = emptyDataFilters());
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold tracking-tight">Data &amp; Ekspor</h1>
      <p class="max-w-3xl text-sm text-muted-foreground">
        Pilih filter, periksa responden yang cocok, lalu unduh. Excel, rangkuman, dan CSV memakai
        filter yang sama. Responden pratinjau tidak pernah ikut.
      </p>
    </div>

    <DataFilters v-model="filters" @reset="resetFilters" />

    <section class="rounded-xl border bg-card" aria-labelledby="data-result-title">
      <div class="flex flex-wrap items-end justify-between gap-3 border-b p-4 md:p-5">
        <div>
          <h2 id="data-result-title" class="font-semibold" aria-live="polite">
            <template v-if="rangeInvalid">Rentang tanggal belum benar</template>
            <template v-else-if="isPending">Menghitung responden...</template>
            <template v-else>{{ total.toLocaleString('id-ID') }} responden cocok</template>
          </h2>
          <p class="mt-1 text-xs text-muted-foreground">
            Kamus_Soal dan Kamus_Produk selalu berisi semua soal dan produk.
          </p>
        </div>
        <DataExportActions :filters="filters" :disabled="exportDisabled" />
      </div>

      <p v-if="rangeInvalid" class="p-6 text-sm text-destructive" role="alert">
        Tanggal "Daftar mulai" tidak boleh setelah "Daftar sampai".
      </p>
      <ErrorState
        v-else-if="error && !data"
        :message="error.message ?? 'Gagal memuat responden.'"
        @retry="refetch()"
      />
      <AdminSkeleton v-else-if="isPending" label="Memuat responden..." variant="table" :rows="6" />
      <div v-else-if="items.length === 0" class="p-6 text-sm">
        <p class="font-medium">Tidak ada responden yang cocok.</p>
        <p class="mt-1 text-muted-foreground">
          Longgarkan salah satu filter atau tekan Reset filter. Tombol ekspor aktif lagi setelah ada
          responden.
        </p>
      </div>
      <DataTable v-else :items="items" :start-number="startNumber" />

      <div
        v-if="!rangeInvalid && total > 0"
        class="flex flex-wrap items-center justify-between gap-3 border-t p-3 text-sm"
      >
        <span class="text-muted-foreground">{{ PAGE_SIZE }} responden per halaman</span>
        <div class="flex items-center gap-2">
          <Button
            variant="outline"
            class="min-h-11"
            :disabled="page <= 1 || isFetching"
            @click="page -= 1"
          >
            Sebelumnya
          </Button>
          <span>Hal {{ page }}/{{ totalPages }}</span>
          <Button
            variant="outline"
            class="min-h-11"
            :disabled="page >= totalPages || isFetching"
            @click="page += 1"
          >
            Berikutnya
          </Button>
        </div>
      </div>
    </section>
  </div>
</template>
