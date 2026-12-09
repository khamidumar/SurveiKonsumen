<script setup>
import { GENDER_LABEL } from '@survei/shared/constants.js';

import { Button } from '@/components/ui/button';

import { STATUS_LABEL } from './respondent-format.js';

const filters = defineModel({ type: Object, required: true });
const emit = defineEmits(['apply', 'reset']);

const INPUT = 'flex h-11 w-full rounded-lg border border-input bg-background px-3';
</script>

<template>
  <form class="rounded-xl border bg-card p-4" @submit.prevent="emit('apply')">
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
      <label class="space-y-1 text-sm sm:col-span-2">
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
      <div class="flex items-end gap-2 sm:col-span-2 lg:col-span-6">
        <Button type="submit" class="min-h-11">Terapkan filter</Button>
        <Button type="button" variant="ghost" class="min-h-11" @click="emit('reset')">Reset</Button>
      </div>
    </div>
  </form>
</template>
