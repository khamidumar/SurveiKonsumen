<script setup>
import { GENDER_LABEL, INCOME_RANGE_LABEL, PAYLATER_LABEL } from '@survei/shared/constants.js';
import { AGE_BANDS, TENDENCY_LABEL } from '@survei/shared/profile/config.js';
import { computed } from 'vue';

import { STATUS_LABEL } from '@/components/admin/respondents/respondent-format.js';
import { Button } from '@/components/ui/button';

import { activeFilterCount } from './data-filters.js';

const filters = defineModel({ type: Object, required: true });
const emit = defineEmits(['reset']);

const AGE_TEXT = { LT_20: 'Di bawah 20 tahun', GTE_40: '40 tahun ke atas' };
const ageOptions = AGE_BANDS.map((b) => [b.key, AGE_TEXT[b.key] ?? `${b.label} tahun`]);

/** Pilihan per filter; nilai kosong = semua. */
const SELECTS = [
  { key: 'status', label: 'Status', options: Object.entries(STATUS_LABEL) },
  { key: 'gender', label: 'Jenis kelamin', options: Object.entries(GENDER_LABEL) },
  { key: 'usia', label: 'Usia', options: ageOptions },
  { key: 'pendapatan', label: 'Pendapatan', options: Object.entries(INCOME_RANGE_LABEL) },
  { key: 'paylater', label: 'PayLater', options: Object.entries(PAYLATER_LABEL) },
  {
    key: 'kecenderungan',
    label: 'Kecenderungan tertinggi',
    options: Object.entries(TENDENCY_LABEL),
  },
];

const active = computed(() => activeFilterCount(filters.value));
const INPUT = 'flex h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm';
</script>

<template>
  <section class="rounded-xl border bg-card p-4 md:p-5" aria-labelledby="data-filter-title">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 id="data-filter-title" class="font-semibold">
        Filter
        <span v-if="active" class="font-normal text-muted-foreground">({{ active }} aktif)</span>
      </h2>
      <Button
        type="button"
        variant="ghost"
        class="min-h-11"
        :disabled="active === 0"
        @click="emit('reset')"
      >
        Reset filter
      </Button>
    </div>
    <div class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label class="space-y-1 text-sm">
        <span class="font-medium">Status</span>
        <select v-model="filters.status" :class="INPUT">
          <option value="">Semua</option>
          <option v-for="[value, text] in SELECTS[0].options" :key="value" :value="value">
            {{ text }}
          </option>
        </select>
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Daftar mulai</span>
        <input v-model="filters.dateFrom" type="date" :class="INPUT" />
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Daftar sampai</span>
        <input v-model="filters.dateTo" type="date" :class="INPUT" />
      </label>
      <label v-for="select in SELECTS.slice(1)" :key="select.key" class="space-y-1 text-sm">
        <span class="font-medium">{{ select.label }}</span>
        <select v-model="filters[select.key]" :class="INPUT">
          <option value="">Semua</option>
          <option v-for="[value, text] in select.options" :key="value" :value="value">
            {{ text }}
          </option>
        </select>
      </label>
    </div>
    <label class="mt-4 flex min-h-11 cursor-pointer items-start gap-3 text-sm">
      <input v-model="filters.excludeFlagged" type="checkbox" class="mt-0.5 size-5 shrink-0" />
      <span>
        <span class="font-medium">Buang data bermasalah</span>
        <span class="block text-muted-foreground">
          Duplikat, gagal cek perhatian, atau selesai jauh lebih cepat dari umumnya.
        </span>
      </span>
    </label>
  </section>
</template>
