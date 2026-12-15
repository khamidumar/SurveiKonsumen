<script setup>
import { Button } from '@/components/ui/button';

import { KRITERIA } from './product-form.js';

const filters = defineModel({ type: Object, required: true });
defineProps({
  kategoriOptions: { type: Array, default: () => [] },
  grupOptions: { type: Array, default: () => [] },
});
const emit = defineEmits(['reset']);

const INPUT = 'flex h-11 w-full rounded-lg border border-input bg-background px-3';
</script>

<template>
  <div class="rounded-xl border bg-card p-4" role="search">
    <!-- Susunan sama dengan filter responden: satu baris mulai xl. -->
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 xl:grid-cols-[2fr_repeat(4,1fr)_auto]">
      <label class="space-y-1 text-sm sm:col-span-2 xl:col-span-1">
        <span class="font-medium">Cari</span>
        <input v-model="filters.q" :class="INPUT" placeholder="Kode / nama / kategori / grup" />
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Kategori</span>
        <select v-model="filters.kategori" :class="INPUT">
          <option value="">Semua</option>
          <option v-for="k in kategoriOptions" :key="k" :value="k">{{ k }}</option>
        </select>
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Grup</span>
        <select v-model="filters.grup" :class="INPUT">
          <option value="">Semua</option>
          <option v-for="g in grupOptions" :key="g" :value="g">{{ g }}</option>
        </select>
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Kriteria</span>
        <select v-model="filters.kriteria" :class="INPUT">
          <option value="">Semua</option>
          <option v-for="k in KRITERIA" :key="k" :value="k">{{ k }}</option>
        </select>
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Aktif</span>
        <select v-model="filters.isActive" :class="INPUT">
          <option value="">Semua</option>
          <option value="true">Aktif</option>
          <option value="false">Nonaktif</option>
        </select>
      </label>
      <Button
        type="button"
        variant="outline"
        class="h-11 self-end sm:col-span-2 lg:col-span-6 xl:col-span-1"
        @click="emit('reset')"
      >
        Reset
      </Button>
    </div>
  </div>
</template>
