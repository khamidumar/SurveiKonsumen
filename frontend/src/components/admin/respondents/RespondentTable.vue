<script setup>
import { formatWibDateTime } from '@survei/shared/time.js';
import { computed } from 'vue';
import { RouterLink } from 'vue-router';

import { durationLabel, STATUS_CLASS, STATUS_LABEL } from './respondent-format.js';
import ScrollRegion from '@/components/common/ScrollRegion.vue';

const props = defineProps({
  items: { type: Array, required: true },
  sort: { type: String, required: true },
  order: { type: String, required: true },
});
const emit = defineEmits(['sort']);
/** id responden yang dicentang (dikelola halaman induk). */
const selected = defineModel('selected', { type: Array, default: () => [] });

const allChecked = computed(
  () => props.items.length > 0 && props.items.every((r) => selected.value.includes(r.id)),
);
const someChecked = computed(() => !allChecked.value && selected.value.length > 0);
function toggleAll(event) {
  selected.value = event.target.checked ? props.items.map((r) => r.id) : [];
}
function toggleOne(id, checked) {
  selected.value = checked ? [...selected.value, id] : selected.value.filter((x) => x !== id);
}
const CHECKBOX = 'size-5 cursor-pointer';

const SORTABLE = [
  ['nama', 'Nama'],
  ['usia', 'Usia'],
  ['status', 'Status'],
  ['startedAt', 'Mulai'],
  ['finishedAt', 'Selesai'],
];
const sortable = Object.fromEntries(SORTABLE);
const ariaSort = (field) =>
  props.sort === field ? (props.order === 'asc' ? 'ascending' : 'descending') : 'none';
const arrow = (field) => (props.sort === field ? (props.order === 'asc' ? ' ↑' : ' ↓') : '');
</script>

<template>
  <ScrollRegion label="Tabel responden">
    <table class="w-full min-w-[960px] text-sm">
      <thead class="bg-muted/40 text-left">
        <tr>
          <th class="w-12 p-3">
            <input
              type="checkbox"
              :class="CHECKBOX"
              :checked="allChecked"
              :indeterminate="someChecked"
              aria-label="Pilih semua responden di halaman ini"
              @change="toggleAll"
            />
          </th>
          <th class="p-3 font-medium">ID</th>
          <template v-for="col in ['nama', 'usia']" :key="col">
            <th class="p-3 font-medium" :aria-sort="ariaSort(col)">
              <button type="button" class="min-h-11 hover:underline" @click="emit('sort', col)">
                {{ sortable[col] }}{{ arrow(col) }}
              </button>
            </th>
          </template>
          <template v-for="col in ['status', 'startedAt', 'finishedAt']" :key="col">
            <th class="p-3 font-medium" :aria-sort="ariaSort(col)">
              <button type="button" class="min-h-11 hover:underline" @click="emit('sort', col)">
                {{ sortable[col] }}{{ arrow(col) }}
              </button>
            </th>
          </template>
          <th class="p-3 font-medium">Durasi</th>
          <th class="p-3 font-medium">Flag</th>
          <th class="p-3 font-medium">Aksi</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in items" :key="row.id" class="border-t align-top">
          <td class="p-3">
            <input
              type="checkbox"
              :class="CHECKBOX"
              :checked="selected.includes(row.id)"
              :aria-label="`Pilih ${row.idResponden}`"
              @change="toggleOne(row.id, $event.target.checked)"
            />
          </td>
          <td class="p-3 font-mono text-xs">{{ row.idResponden }}</td>
          <td class="p-3 font-medium">{{ row.nama }}</td>
          <td class="p-3">{{ row.usia }}</td>
          <td class="p-3">
            <span class="rounded px-2 py-0.5 text-xs" :class="STATUS_CLASS[row.status]">
              {{ STATUS_LABEL[row.status] }}
            </span>
          </td>
          <td class="whitespace-nowrap p-3 text-xs">{{ formatWibDateTime(row.startedAt) }}</td>
          <td class="whitespace-nowrap p-3 text-xs">
            {{ row.finishedAt ? formatWibDateTime(row.finishedAt) : '-' }}
          </td>
          <td class="whitespace-nowrap p-3">{{ durationLabel(row.durasiMenit) }}</td>
          <td class="p-3">
            <div class="flex flex-wrap gap-1">
              <span
                v-if="row.dupFlag"
                class="rounded bg-destructive/15 px-2 py-0.5 text-xs text-destructive"
              >
                Duplikat
              </span>
              <span
                v-if="row.attentionPassed === false"
                class="rounded bg-destructive/15 px-2 py-0.5 text-xs text-destructive"
              >
                Gagal atensi
              </span>
              <span
                v-if="!row.dupFlag && row.attentionPassed !== false"
                class="text-xs text-muted-foreground"
              >
                -
              </span>
            </div>
          </td>
          <td class="p-3">
            <RouterLink
              :to="`/admin/responden/${row.id}`"
              class="inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-medium hover:bg-muted"
              :aria-label="`Detail ${row.idResponden}`"
            >
              Detail
            </RouterLink>
          </td>
        </tr>
      </tbody>
    </table>
  </ScrollRegion>
</template>
