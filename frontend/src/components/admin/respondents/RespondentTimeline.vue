<script setup>
import { formatWibDateTime } from '@survei/shared/time.js';

import DetailCard from './DetailCard.vue';
import { EVENT_LABEL, metaText } from './respondent-format.js';
import ScrollRegion from '@/components/common/ScrollRegion.vue';

defineProps({ events: { type: Array, required: true } });
</script>

<template>
  <DetailCard :title="`Timeline perilaku (${events.length})`">
    <p v-if="events.length === 0" class="text-sm text-muted-foreground">Belum ada event.</p>
    <ScrollRegion v-else label="Tabel log perilaku">
      <table class="w-full min-w-[820px] text-sm">
        <thead class="bg-muted/40 text-left">
          <tr>
            <th class="p-2 font-medium">Waktu</th>
            <th class="p-2 font-medium">Event</th>
            <th class="p-2 font-medium">Produk</th>
            <th class="p-2 font-medium">Qty</th>
            <th class="p-2 font-medium">Durasi</th>
            <th class="p-2 font-medium">Meta</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in events" :key="e.id" class="border-t align-top">
            <td class="whitespace-nowrap p-2 text-xs">{{ formatWibDateTime(e.serverTs) }}</td>
            <td class="p-2">
              <div>{{ EVENT_LABEL[e.type] ?? e.type }}</div>
              <div class="font-mono text-[11px] text-muted-foreground">{{ e.type }}</div>
            </td>
            <td class="p-2 font-mono text-xs">{{ e.productKode || '-' }}</td>
            <td class="p-2">{{ e.qty ?? '-' }}</td>
            <td class="whitespace-nowrap p-2">
              {{ e.durationMs === null ? '-' : `${e.durationMs} ms` }}
            </td>
            <td class="max-w-[320px] break-words p-2 text-xs">{{ metaText(e.meta) }}</td>
          </tr>
        </tbody>
      </table>
    </ScrollRegion>
  </DetailCard>
</template>
