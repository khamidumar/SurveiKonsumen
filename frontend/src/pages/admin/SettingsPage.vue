<script setup>
import { useQuery, useQueryClient } from '@tanstack/vue-query';
import { ref, watch } from 'vue';

import { getSettings, updateSettings } from '@/api/admin/settings.js';
import DangerZone from '@/components/admin/settings/DangerZone.vue';
import ErrorState from '@/components/common/ErrorState.vue';
import LoadingState from '@/components/common/LoadingState.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

const queryClient = useQueryClient();
const {
  data,
  isPending,
  error: loadError,
  refetch,
} = useQuery({
  queryKey: ['admin-settings'],
  queryFn: getSettings,
});

const form = ref(null);
const error = ref(null);
const saved = ref(false);
const saving = ref(false);

watch(
  data,
  (value) => {
    if (value) form.value = { ...value };
  },
  { immediate: true },
);

const NUMBER_FIELDS = [
  { key: 'saldoAwal', label: 'Saldo awal (Rp)', min: 0 },
  { key: 'catalogSize', label: 'Jumlah produk katalog', min: 1, max: 100 },
  { key: 'dominantRatio', label: 'Rasio produk dominan (%)', min: 0, max: 100 },
  { key: 'maxQtyPerProduct', label: 'Maks qty per produk', min: 1, max: 100 },
];
const SWITCH_FIELDS = [
  { key: 'surveyOpen', label: 'Survei dibuka' },
  { key: 'randomizeQuestionOrder', label: 'Acak urutan soal' },
  { key: 'randomizeCatalogOrder', label: 'Acak urutan katalog' },
];

async function onSave() {
  if (!form.value) return;
  saved.value = false;
  error.value = null;
  saving.value = true;
  try {
    const f = form.value;
    const updated = await updateSettings({
      saldoAwal: Number(f.saldoAwal),
      catalogSize: Number(f.catalogSize),
      dominantRatio: Number(f.dominantRatio),
      maxQtyPerProduct: Number(f.maxQtyPerProduct),
      surveyOpen: f.surveyOpen,
      randomizeQuestionOrder: f.randomizeQuestionOrder,
      randomizeCatalogOrder: f.randomizeCatalogOrder,
    });
    queryClient.setQueryData(['admin-settings'], updated);
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    saved.value = true;
  } catch (err) {
    error.value = err.message ?? 'Gagal menyimpan pengaturan.';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <LoadingState v-if="isPending" label="Memuat pengaturan..." />
  <ErrorState v-else-if="loadError && !form" :message="loadError.message" @retry="refetch()" />
  <div v-else-if="form" class="space-y-6">
    <h1 class="text-2xl font-bold tracking-tight">Pengaturan</h1>

    <p v-if="error" class="text-sm text-destructive" role="alert">{{ error }}</p>
    <p v-if="saved" class="text-sm text-success" role="status">
      Pengaturan berhasil disimpan dan tercatat di audit log.
    </p>

    <div class="rounded-2xl border bg-card p-6 shadow-sm">
      <div class="grid gap-6 sm:grid-cols-2">
        <div v-for="f in NUMBER_FIELDS" :key="f.key" class="space-y-2">
          <Label :for="f.key">{{ f.label }}</Label>
          <Input :id="f.key" v-model.number="form[f.key]" type="number" :min="f.min" :max="f.max" />
        </div>
      </div>

      <div class="mt-6 flex flex-wrap gap-6">
        <div v-for="f in SWITCH_FIELDS" :key="f.key" class="flex items-center gap-3">
          <Switch :id="f.key" v-model="form[f.key]" />
          <Label :for="f.key" class="text-sm font-medium">{{ f.label }}</Label>
        </div>
      </div>

      <div class="mt-6">
        <Button :disabled="saving" @click="onSave">Simpan</Button>
      </div>
    </div>

    <DangerZone />
  </div>
</template>
