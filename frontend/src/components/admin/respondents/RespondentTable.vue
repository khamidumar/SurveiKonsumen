<script setup>
import { PRODUCT_CRITERIA_LABEL } from '@survei/shared/constants.js';
import { TENDENCY_LABEL } from '@survei/shared/profile/config.js';
import { computed } from 'vue';
import { RouterLink, useRouter } from 'vue-router';

import { STATUS_CLASS, STATUS_LABEL } from './respondent-format.js';
import ScrollRegion from '@/components/common/ScrollRegion.vue';

const props = defineProps({
  items: { type: Array, required: true },
  sort: { type: String, required: true },
  order: { type: String, required: true },
  /** Nomor urut baris pertama (berlanjut antar halaman). */
  startNumber: { type: Number, required: true },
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

const router = useRouter();
const detailPath = (row) => `/admin/responden/${row.id}`;
// Seluruh baris bisa diklik; link nama tetap jalur untuk keyboard dan Ctrl+klik.
function openDetail(row, event) {
  if (event.target.closest('a, input, label')) return;
  if (window.getSelection()?.toString()) return;
  router.push(detailPath(row));
}

const TENDENCY_COLUMNS = ['tertinggi', 'terendah'];
const sortable = { nama: 'Nama', usia: 'Usia', status: 'Status' };
const ariaSort = (field) =>
  props.sort === field ? (props.order === 'asc' ? 'ascending' : 'descending') : 'none';
const arrow = (field) => (props.sort === field ? (props.order === 'asc' ? ' ↑' : ' ↓') : '');
</script>

<template>
  <ScrollRegion label="Tabel responden">
    <table class="w-full min-w-[1000px] text-sm">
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
          <th class="p-3 font-medium">No</th>
          <th class="p-3 font-medium">ID</th>
          <th
            v-for="col in ['nama', 'usia', 'status']"
            :key="col"
            class="p-3 font-medium"
            :aria-sort="ariaSort(col)"
          >
            <button type="button" class="min-h-11 hover:underline" @click="emit('sort', col)">
              {{ sortable[col] }}{{ arrow(col) }}
            </button>
          </th>
          <th class="p-3 font-medium">Kecenderungan tertinggi</th>
          <th class="p-3 font-medium">Kecenderungan terendah</th>
          <th class="p-3 font-medium">Kriteria dominan dibeli</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(row, index) in items"
          :key="row.id"
          class="group cursor-pointer border-t align-top"
          @click="openDetail(row, $event)"
        >
          <td class="cursor-auto p-3" @click.stop>
            <input
              type="checkbox"
              :class="CHECKBOX"
              :checked="selected.includes(row.id)"
              :aria-label="`Pilih ${row.idResponden}`"
              @change="toggleOne(row.id, $event.target.checked)"
            />
          </td>
          <td class="p-3 tabular-nums">{{ startNumber + index }}</td>
          <td class="p-3 font-mono text-xs">{{ row.idResponden }}</td>
          <td class="p-3 font-medium">
            <RouterLink
              :to="detailPath(row)"
              class="-my-3 inline-flex min-h-11 items-center group-hover:underline"
            >
              {{ row.nama }}
            </RouterLink>
          </td>
          <td class="p-3 tabular-nums">{{ row.usia }}</td>
          <td class="p-3">
            <span class="rounded px-2 py-0.5 text-xs" :class="STATUS_CLASS[row.status]">
              {{ STATUS_LABEL[row.status] }}
            </span>
          </td>
          <td v-for="col in TENDENCY_COLUMNS" :key="col" class="p-3">
            <template v-if="row[col]">
              {{ TENDENCY_LABEL[row[col].code] }}
              <span class="block text-xs tabular-nums text-muted-foreground">
                skor {{ row[col].score.toLocaleString('id-ID') }}
              </span>
            </template>
            <template v-else>-</template>
          </td>
          <td class="p-3">{{ PRODUCT_CRITERIA_LABEL[row.kriteriaDominan] ?? '-' }}</td>
        </tr>
      </tbody>
    </table>
  </ScrollRegion>
</template>
