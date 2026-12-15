<script setup>
import { GENDER_LABEL } from '@survei/shared/constants.js';

import { Button } from '@/components/ui/button';

import { STATUS_LABEL } from './respondent-format.js';

const filters = defineModel({ type: Object, required: true });
const emit = defineEmits(['reset']);

const INPUT = 'flex h-11 w-full rounded-lg border border-input bg-background px-3';
</script>

<template>
  <div class="rounded-xl border bg-card p-4" role="search">
    <!-- Satu baris baru mulai xl; di bawah itu kolom tanggal terlalu sempit bila Reset ikut. -->
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 xl:grid-cols-[2fr_repeat(4,1fr)_auto]">
      <label class="space-y-1 text-sm sm:col-span-2 xl:col-span-1">
        <span class="font-medium">Cari nama</span>
        <input v-model="filters.q" :class="INPUT" placeholder="Nama responden" maxlength="120" />
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Status</span>
        <select v-model="filters.status" :class="INPUT">
          <option value="">Semua</option>
          <option v-for="(label, value) in STATUS_LABEL" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Jenis kelamin</span>
        <select v-model="filters.gender" :class="INPUT">
          <option value="">Semua</option>
          <option v-for="(label, value) in GENDER_LABEL" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Mulai dari</span>
        <input v-model="filters.dateFrom" type="date" :class="INPUT" />
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Sampai</span>
        <input v-model="filters.dateTo" type="date" :class="INPUT" />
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
