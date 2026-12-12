<script setup>
import { EXPORT_SHEET_NAMES } from '@survei/shared/constants.js';
import { ref } from 'vue';

import { exportUrl, summaryExportUrl } from '@/api/admin/respondents.js';
import { buttonVariants } from '@/components/ui/button';

const scope = ref('all');
const sheet = ref(EXPORT_SHEET_NAMES[0]);
const SELECT = 'flex h-11 w-full rounded-lg border border-input bg-background px-3 text-sm';
</script>

<template>
  <section class="rounded-xl border bg-card p-5" aria-labelledby="export-title">
    <h2 id="export-title" class="font-semibold">Ekspor data</h2>
    <p class="mt-1 max-w-3xl text-sm text-muted-foreground">
      Excel berisi 8 sheet. CSV mengekspor satu sheet (UTF-8). Responden pratinjau tidak ikut.
    </p>
    <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
      <label class="space-y-1 text-sm">
        <span class="font-medium">Cakupan</span>
        <select v-model="scope" :class="SELECT">
          <option value="all">Semua responden</option>
          <option value="completed">Hanya yang selesai</option>
        </select>
      </label>
      <a :href="exportUrl({ scope })" :class="buttonVariants()" class="min-h-11" download>
        Ekspor Excel
      </a>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Sheet CSV</span>
        <select v-model="sheet" :class="SELECT">
          <option v-for="name in EXPORT_SHEET_NAMES" :key="name" :value="name">{{ name }}</option>
        </select>
      </label>
      <a
        :href="exportUrl({ scope, format: 'csv', sheet })"
        :class="buttonVariants({ variant: 'outline' })"
        class="min-h-11"
        download
      >
        Ekspor CSV
      </a>
    </div>
    <div class="mt-5 flex flex-wrap items-center gap-3 border-t pt-5">
      <a
        :href="summaryExportUrl({ groupBy: 'gender' })"
        :class="buttonVariants({ variant: 'secondary' })"
        class="min-h-11"
        download
        data-testid="export-summary"
      >
        Ekspor rangkuman (Excel)
      </a>
      <p class="max-w-2xl text-sm text-muted-foreground">
        Hanya yang penting: progres, kualitas data, dan sebaran tipe pembeli. Untuk rangkuman dengan
        filter tertentu, pakai tombol di panel Kecenderungan belanja.
      </p>
    </div>
  </section>
</template>
