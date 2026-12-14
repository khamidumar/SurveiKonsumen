<script setup>
import { GENDER_LABEL } from '@survei/shared/constants.js';
import { TENDENCY_LABEL } from '@survei/shared/profile/config.js';
import { formatWibDateTime } from '@survei/shared/time.js';
import { RouterLink, useRouter } from 'vue-router';

import { STATUS_CLASS, STATUS_LABEL } from '@/components/admin/respondents/respondent-format.js';
import ScrollRegion from '@/components/common/ScrollRegion.vue';

defineProps({
  items: { type: Array, required: true },
  /** Nomor urut baris pertama (berlanjut antar halaman). */
  startNumber: { type: Number, required: true },
});

const router = useRouter();
const detailPath = (row) => `/admin/responden/${row.id}`;
// Baris bisa diklik seperti di menu Responden; link nama tetap jalur keyboard dan Ctrl+klik.
function openDetail(row, event) {
  if (event.target.closest('a')) return;
  if (window.getSelection()?.toString()) return;
  router.push(detailPath(row));
}
/** `DD-MM-YYYY` WIB. */
const dateOf = (value) => formatWibDateTime(value).slice(0, 10).split('-').reverse().join('-');
</script>

<template>
  <ScrollRegion label="Tabel responden yang cocok">
    <table class="w-full min-w-[820px] text-sm">
      <thead class="bg-muted/40 text-left">
        <tr>
          <th class="p-3 font-medium">No</th>
          <th class="p-3 font-medium">ID</th>
          <th class="p-3 font-medium">Nama</th>
          <th class="p-3 font-medium">Usia</th>
          <th class="p-3 font-medium">Jenis kelamin</th>
          <th class="p-3 font-medium">Status</th>
          <th class="p-3 font-medium">Daftar</th>
          <th class="p-3 font-medium">Kecenderungan tertinggi</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(row, index) in items"
          :key="row.id"
          class="group cursor-pointer border-t align-top"
          @click="openDetail(row, $event)"
        >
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
          <td class="p-3 tabular-nums">{{ row.usia ?? '-' }}</td>
          <td class="p-3">{{ GENDER_LABEL[row.gender] ?? '-' }}</td>
          <td class="p-3">
            <span class="rounded px-2 py-0.5 text-xs" :class="STATUS_CLASS[row.status]">
              {{ STATUS_LABEL[row.status] }}
            </span>
          </td>
          <td class="whitespace-nowrap p-3 tabular-nums">{{ dateOf(row.startedAt) }}</td>
          <td class="p-3">
            <template v-if="row.tertinggi">
              {{ TENDENCY_LABEL[row.tertinggi.code] }}
              <span class="block text-xs tabular-nums text-muted-foreground">
                skor {{ row.tertinggi.score.toLocaleString('id-ID') }}
              </span>
            </template>
            <template v-else>-</template>
          </td>
        </tr>
      </tbody>
    </table>
  </ScrollRegion>
</template>
