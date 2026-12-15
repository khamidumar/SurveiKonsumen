<script setup>
import { EXPORT_SHEET_NAMES } from '@survei/shared/constants.js';
import { computed, ref } from 'vue';

import { Button, buttonVariants } from '@/components/ui/button';

import { dataExportUrl, dataSummaryUrl, GUIDE_SHEET, guideUrl } from './data-filters.js';

const props = defineProps({
  filters: { type: Object, required: true },
  /** Tombol nonaktif saat tidak ada responden cocok atau daftar belum siap. */
  disabled: { type: Boolean, default: false },
});

const sheet = ref(EXPORT_SHEET_NAMES[0]);
const isGuide = computed(() => sheet.value === GUIDE_SHEET);
const SELECT = 'flex h-11 w-full rounded-lg border border-input bg-background px-3 text-sm';

const links = () => [
  { key: 'xlsx', label: 'Ekspor Excel 8 sheet', href: dataExportUrl(props.filters) },
  {
    key: 'summary',
    label: 'Ekspor rangkuman',
    href: dataSummaryUrl(props.filters),
    variant: 'outline',
  },
];

/** Tombol di samping daftar: panduan tidak bergantung pada responden yang cocok. */
const single = computed(() =>
  isGuide.value
    ? { key: 'guide', label: 'Unduh Excel', href: guideUrl, disabled: false }
    : {
        key: 'csv',
        label: 'Ekspor CSV',
        href: dataExportUrl(props.filters, { format: 'csv', sheet: sheet.value }),
        disabled: props.disabled,
      },
);
</script>

<template>
  <div class="flex flex-wrap items-end gap-2">
    <template v-for="link in links()" :key="link.key">
      <Button v-if="disabled" :variant="link.variant" class="min-h-11" disabled>
        {{ link.label }}
      </Button>
      <a
        v-else
        :href="link.href"
        :class="buttonVariants({ variant: link.variant })"
        class="min-h-11"
        :data-testid="`data-export-${link.key}`"
        download
      >
        {{ link.label }}
      </a>
    </template>
    <div class="flex w-full flex-wrap gap-2 sm:w-auto">
      <label class="min-w-56 flex-1 sm:w-60 sm:flex-none">
        <span class="sr-only">Sheet CSV</span>
        <select v-model="sheet" :class="SELECT" aria-label="Sheet CSV">
          <option v-for="name in EXPORT_SHEET_NAMES" :key="name" :value="name">{{ name }}</option>
          <option :value="GUIDE_SHEET">{{ GUIDE_SHEET }}</option>
        </select>
      </label>
      <Button v-if="single.disabled" variant="outline" class="min-h-11" disabled>
        {{ single.label }}
      </Button>
      <a
        v-else
        :href="single.href"
        :class="buttonVariants({ variant: 'outline' })"
        class="min-h-11"
        :data-testid="`data-export-${single.key}`"
        download
      >
        {{ single.label }}
      </a>
    </div>
  </div>
</template>
