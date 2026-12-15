<script setup>
import { GENDER_LABEL, INCOME_RANGE_LABEL, PAYLATER_LABEL } from '@survei/shared/constants.js';
import { AGE_BANDS, TENDENCY_LABEL } from '@survei/shared/profile/config.js';
import { ChevronDown } from '@lucide/vue';
import { computed, ref } from 'vue';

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

// Tiga filter yang paling sering dipakai selalu tampil; sisanya dibuka lewat judul "Filter".
const PRIMARY = ['status', 'gender', 'pendapatan'];
const primary = PRIMARY.map((key) => SELECTS.find((s) => s.key === key));
const secondary = SELECTS.filter((s) => !PRIMARY.includes(s.key));
const open = ref(false);

const active = computed(() => activeFilterCount(filters.value));
const INPUT = 'flex h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm';
</script>

<template>
  <section class="rounded-xl border bg-card p-4 md:p-5" aria-labelledby="data-filter-title">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="font-semibold">
        <button
          type="button"
          class="flex min-h-11 flex-wrap items-center gap-2 rounded-lg text-left"
          :aria-expanded="open"
          aria-controls="data-filter-more"
          @click="open = !open"
        >
          <span id="data-filter-title">Filter</span>
          <span v-if="active" class="font-normal text-muted-foreground">({{ active }} aktif)</span>
          <ChevronDown
            class="size-4 transition-transform motion-reduce:transition-none"
            :class="open && 'rotate-180'"
            aria-hidden="true"
          />
          <span class="text-sm text-primary">{{ open ? 'Sembunyikan' : 'Lihat semua' }}</span>
        </button>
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
    <div class="mt-3 grid gap-3 sm:grid-cols-3">
      <label v-for="select in primary" :key="select.key" class="space-y-1 text-sm">
        <span class="font-medium">{{ select.label }}</span>
        <select v-model="filters[select.key]" :class="INPUT">
          <option value="">Semua</option>
          <option v-for="[value, text] in select.options" :key="value" :value="value">
            {{ text }}
          </option>
        </select>
      </label>
    </div>
    <div v-show="open" id="data-filter-more">
      <div class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label class="space-y-1 text-sm">
          <span class="font-medium">Daftar mulai</span>
          <input v-model="filters.dateFrom" type="date" :class="INPUT" />
        </label>
        <label class="space-y-1 text-sm">
          <span class="font-medium">Daftar sampai</span>
          <input v-model="filters.dateTo" type="date" :class="INPUT" />
        </label>
        <label v-for="select in secondary" :key="select.key" class="space-y-1 text-sm">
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
    </div>
  </section>
</template>
