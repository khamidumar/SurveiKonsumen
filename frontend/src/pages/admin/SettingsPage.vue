<script setup>
import {
  PAGINATION_MODE_LABEL,
  PAGINATION_MODE_VALUES,
  QUESTIONS_PER_PAGE_VALUES,
} from '@survei/shared/constants.js';
import { useQuery, useQueryClient } from '@tanstack/vue-query';
import { ref, watch } from 'vue';
import { vReveal } from '@/directives/reveal.js';

import { getSettings, updateSettings } from '@/api/admin/settings.js';
import DangerZone from '@/components/admin/settings/DangerZone.vue';
import ErrorState from '@/components/common/ErrorState.vue';
import AdminSkeleton from '@/components/admin/AdminSkeleton.vue';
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
  { key: 'maxQtyPerProduct', label: 'Maks qty per produk', min: 1, max: 100 },
  {
    key: 'autoCloseDays',
    label: 'Anggap selesai setelah tidak aktif (hari)',
    min: 0,
    max: 365,
    hint: 'Isi 0 kalau tidak mau otomatis.',
  },
];
const SWITCH_FIELDS = [
  { key: 'surveyOpen', label: 'Survei dibuka' },
  { key: 'randomizeQuestionOrder', label: 'Acak urutan soal' },
  { key: 'randomizeCatalogOrder', label: 'Acak urutan katalog' },
];

const SELECT_CLASS =
  'flex h-11 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/** Payload dibentuk dari daftar field di atas (skema server strict: field lain ditolak). */
function settingsPayload(f) {
  return {
    ...Object.fromEntries(NUMBER_FIELDS.map(({ key }) => [key, Number(f[key])])),
    ...Object.fromEntries(SWITCH_FIELDS.map(({ key }) => [key, f[key]])),
    paginationMode: f.paginationMode,
    questionsPerPage: Number(f.questionsPerPage),
  };
}

async function onSave() {
  if (!form.value) return;
  saved.value = false;
  error.value = null;
  // `Number('')` adalah 0: kolom yang dikosongkan akan tersimpan sebagai Rp 0 tanpa cek ini.
  const empty = NUMBER_FIELDS.find(({ key }) => typeof form.value[key] !== 'number');
  if (empty) {
    error.value = `${empty.label} belum diisi.`;
    return;
  }
  saving.value = true;
  try {
    const updated = await updateSettings(settingsPayload(form.value));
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
  <AdminSkeleton v-if="isPending" label="Memuat pengaturan..." variant="panel" :rows="6" />
  <ErrorState v-else-if="loadError && !form" :message="loadError.message" @retry="refetch()" />
  <div v-else-if="form" class="space-y-6">
    <h1 class="text-2xl font-bold tracking-tight">Pengaturan</h1>

    <p v-if="error" class="text-sm text-destructive" role="alert">{{ error }}</p>
    <p v-if="saved" class="text-sm text-success" role="status">
      Pengaturan berhasil disimpan dan tercatat di audit log.
    </p>

    <!-- Dua kolom di layar lebar: pengaturan di kiri, zona bahaya di kanan. -->
    <div class="grid gap-6 xl:grid-cols-2 xl:items-start">
      <div class="rounded-xl border bg-card p-6">
        <div class="grid gap-6 sm:grid-cols-2">
          <div v-for="f in NUMBER_FIELDS" :key="f.key" class="space-y-2">
            <Label :for="f.key">{{ f.label }}</Label>
            <Input
              :id="f.key"
              v-model.number="form[f.key]"
              type="number"
              :min="f.min"
              :max="f.max"
              :aria-describedby="f.hint ? `${f.key}-hint` : undefined"
            />
            <p v-if="f.hint" :id="`${f.key}-hint`" class="text-xs text-muted-foreground">
              {{ f.hint }}
            </p>
          </div>
        </div>

        <fieldset class="mt-6 grid gap-6 sm:grid-cols-2">
          <legend class="mb-3 text-sm font-semibold">Halaman survei</legend>
          <div class="space-y-2">
            <Label for="paginationMode">Pembagian halaman</Label>
            <select id="paginationMode" v-model="form.paginationMode" :class="SELECT_CLASS">
              <option v-for="mode in PAGINATION_MODE_VALUES" :key="mode" :value="mode">
                {{ PAGINATION_MODE_LABEL[mode] }}
              </option>
            </select>
          </div>
          <div class="space-y-2">
            <Label for="questionsPerPage">Maks soal per halaman</Label>
            <select
              id="questionsPerPage"
              v-model.number="form.questionsPerPage"
              :class="SELECT_CLASS"
            >
              <option v-for="n in QUESTIONS_PER_PAGE_VALUES" :key="n" :value="n">
                {{ n }} soal
              </option>
            </select>
          </div>
          <p class="text-xs text-muted-foreground sm:col-span-2">
            Berlaku untuk responden yang membuka survei setelah disimpan. Mode per bagian memecah
            bagian yang lebih panjang dari batas ini secara rata.
          </p>
        </fieldset>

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

      <DangerZone v-reveal />
    </div>
  </div>
</template>
