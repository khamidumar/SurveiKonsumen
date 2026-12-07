<script setup>
import { Button } from '@/components/ui/button';

import { GENDER_TAGS, KRITERIA } from './product-form.js';

const filters = defineModel({ type: Object, required: true });
defineProps({
  kategoriOptions: { type: Array, default: () => [] },
  grupOptions: { type: Array, default: () => [] },
});
const emit = defineEmits(['apply', 'reset']);

const INPUT = 'flex h-11 w-full rounded-lg border border-input bg-background px-3';
</script>

<template>
  <form class="rounded-2xl border bg-card p-4 shadow-sm" @submit.prevent="emit('apply')">
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
      <label class="space-y-1 text-sm sm:col-span-2">
        <span class="font-medium">Cari</span>
        <input v-model="filters.q" :class="INPUT" placeholder="Kode / nama / kategori / grup" />
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Kategori</span>
        <input v-model="filters.kategori" :class="INPUT" list="kategori-list" />
        <datalist id="kategori-list">
          <option v-for="k in kategoriOptions" :key="k" :value="k" />
        </datalist>
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Grup</span>
        <input v-model="filters.grup" :class="INPUT" list="grup-list" />
        <datalist id="grup-list">
          <option v-for="g in grupOptions" :key="g" :value="g" />
        </datalist>
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Gender tag</span>
        <select v-model="filters.genderTag" :class="INPUT">
          <option value="">Semua</option>
          <option v-for="g in GENDER_TAGS" :key="g" :value="g">{{ g }}</option>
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
      <div class="flex items-end gap-2 sm:col-span-2 lg:col-span-6">
        <Button type="submit" variant="outline" class="min-h-11">Terapkan filter</Button>
        <Button type="button" variant="ghost" class="min-h-11" @click="emit('reset')">Reset</Button>
      </div>
    </div>
  </form>
</template>
