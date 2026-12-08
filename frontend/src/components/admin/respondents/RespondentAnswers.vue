<script setup>
import { formatWibDateTime } from '@survei/shared/time.js';

import DetailCard from './DetailCard.vue';

defineProps({ answers: { type: Array, required: true } });
</script>

<template>
  <DetailCard :title="`Jawaban survei (${answers.length})`">
    <p v-if="answers.length === 0" class="text-sm text-muted-foreground">Belum ada jawaban.</p>
    <div v-else class="overflow-x-auto">
      <table class="w-full min-w-[640px] text-sm">
        <thead class="bg-muted/40 text-left">
          <tr>
            <th class="p-2 font-medium">Soal</th>
            <th class="p-2 font-medium">Teks saat dijawab</th>
            <th class="p-2 font-medium">Nilai</th>
            <th class="p-2 font-medium">Waktu</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in answers" :key="a.questionId" class="border-t align-top">
            <td class="p-2 font-mono text-xs">{{ a.code }} v{{ a.version }}</td>
            <td class="p-2">{{ a.questionTextSnap }}</td>
            <td class="p-2 font-medium">{{ a.value }}</td>
            <td class="whitespace-nowrap p-2 text-xs">{{ formatWibDateTime(a.answeredAt) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </DetailCard>
</template>
