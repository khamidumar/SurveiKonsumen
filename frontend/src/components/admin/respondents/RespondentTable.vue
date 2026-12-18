<script setup>
import { PRODUCT_CRITERIA_LABEL } from '@survei/shared/constants.js';
import { TENDENCY_LABEL } from '@survei/shared/profile/config.js';
import { ArrowUp } from '@lucide/vue';
import { computed } from 'vue';
import { RouterLink, useRouter } from 'vue-router';

import { progressLabel, STATUS_CLASS, STATUS_LABEL } from './respondent-format.js';
import ScrollRegion from '@/components/common/ScrollRegion.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { cn } from '@/lib/utils.js';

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
// Area sentuh 44 px di sekeliling kotak centang 20 px.
const CHECK_HIT = '-m-3 grid min-h-11 min-w-11 cursor-pointer place-items-center';

// Satu tata letak saja di DOM (bukan dua yang disembunyikan CSS): label dan peran tidak ganda.
const isDesktop = useMediaQuery('(min-width: 1024px)');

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
// Ikon panah: terang dan berputar 180 derajat saat urutan turun; redup pada kolom yang tidak
// sedang dipakai, supaya terlihat bahwa kolom itu bisa diurutkan.
const arrowClass = (field) =>
  cn(
    'size-3.5 transition-[transform,opacity] duration-150 ease-out motion-reduce:transition-none',
    props.sort === field
      ? cn('opacity-100', props.order === 'desc' && 'rotate-180')
      : 'opacity-40 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100',
  );
// Baris masuk bergilir 40 ms, dibatasi 8 langkah agar halaman 20 baris tidak terasa lambat.
const stagger = (index) => ({ '--i': Math.min(index, 8) });
</script>

<template>
  <!-- HP/tablet: kartu per responden. Desktop (lg): tabel penuh dengan kolom kecenderungan. -->
  <div v-if="!isDesktop">
    <div role="group" aria-label="Urutkan daftar" class="flex flex-wrap items-center gap-1 border-b p-2 text-sm">
      <span class="px-2 text-muted-foreground">Urutkan</span>
      <button
        v-for="col in ['nama', 'usia', 'status']"
        :key="col"
        type="button"
        class="group/sort inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 font-medium hover:underline"
        @click="emit('sort', col)"
      >
        {{ sortable[col] }}
        <ArrowUp :class="arrowClass(col)" aria-hidden="true" />
      </button>
    </div>
    <ul class="grid gap-3 p-3" aria-label="Daftar responden">
      <li
        v-for="(row, index) in items"
        :key="row.id"
        class="rise cursor-pointer rounded-xl border p-3"
        :style="stagger(index)"
        @click="openDetail(row, $event)"
      >
        <div class="flex items-start gap-1">
          <label class="-ml-2 grid min-h-11 min-w-11 shrink-0 cursor-pointer place-items-center">
            <input
              type="checkbox"
              :class="CHECKBOX"
              :checked="selected.includes(row.id)"
              :aria-label="`Pilih ${row.idResponden}`"
              @change="toggleOne(row.id, $event.target.checked)"
            />
          </label>
          <div class="min-w-0 flex-1">
            <RouterLink
              :to="detailPath(row)"
              class="inline-flex min-h-11 items-center break-words font-semibold"
            >
              {{ row.nama }}
            </RouterLink>
            <p class="-mt-2 font-mono text-xs text-muted-foreground">
              {{ row.idResponden }} · usia {{ row.usia }}
            </p>
          </div>
          <span class="shrink-0 rounded px-2 py-0.5 text-xs" :class="STATUS_CLASS[row.status]">
            {{ STATUS_LABEL[row.status] }}
          </span>
        </div>
        <p v-if="progressLabel(row)" class="mt-1 text-xs tabular-nums text-muted-foreground">
          {{ progressLabel(row) }}
        </p>
        <dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <template v-for="col in TENDENCY_COLUMNS" :key="col">
            <dt class="text-muted-foreground">
              {{ col === 'tertinggi' ? 'Tertinggi' : 'Terendah' }}
            </dt>
            <dd class="text-right">
              {{ row[col] ? TENDENCY_LABEL[row[col].code] : '-' }}
            </dd>
          </template>
          <dt class="text-muted-foreground">Kriteria dominan</dt>
          <dd class="text-right">{{ PRODUCT_CRITERIA_LABEL[row.kriteriaDominan] ?? '-' }}</dd>
        </dl>
      </li>
    </ul>
  </div>

  <ScrollRegion v-else label="Tabel responden">
    <table class="w-full min-w-[1000px] text-sm">
      <thead class="bg-muted/40 text-left">
        <tr>
          <th class="w-12 p-3">
            <label :class="CHECK_HIT">
              <input
                type="checkbox"
                :class="CHECKBOX"
                :checked="allChecked"
                :indeterminate="someChecked"
                aria-label="Pilih semua responden di halaman ini"
                @change="toggleAll"
              />
            </label>
          </th>
          <th class="p-3 font-medium">No</th>
          <th class="p-3 font-medium">ID</th>
          <th
            v-for="col in ['nama', 'usia', 'status']"
            :key="col"
            class="p-3 font-medium"
            :aria-sort="ariaSort(col)"
          >
            <button
              type="button"
              class="group/sort inline-flex min-h-11 items-center gap-1.5 hover:underline"
              @click="emit('sort', col)"
            >
              {{ sortable[col] }}
              <ArrowUp :class="arrowClass(col)" aria-hidden="true" />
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
          class="rise group cursor-pointer border-t align-top transition-colors duration-150 focus-within:bg-muted/70 hover:bg-muted/70"
          :style="stagger(index)"
          @click="openDetail(row, $event)"
        >
          <td class="cursor-auto p-3" @click.stop>
            <label :class="CHECK_HIT">
              <input
                type="checkbox"
                :class="CHECKBOX"
                :checked="selected.includes(row.id)"
                :aria-label="`Pilih ${row.idResponden}`"
                @change="toggleOne(row.id, $event.target.checked)"
              />
            </label>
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
            <span
              v-if="progressLabel(row)"
              class="mt-1.5 block max-w-[18ch] text-xs tabular-nums text-muted-foreground"
            >
              {{ progressLabel(row) }}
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
