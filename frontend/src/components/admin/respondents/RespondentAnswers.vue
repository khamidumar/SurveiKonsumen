<script setup>
import { formatWibDateTime } from '@survei/shared/time.js';

import DetailCard from './DetailCard.vue';
import ScrollRegion from '@/components/common/ScrollRegion.vue';

defineProps({ answers: { type: Array, required: true } });
</script>

<template>
  <DetailCard :title="`Jawaban survei (${answers.length})`">
    <p v-if="answers.length === 0" class="text-sm text-muted-foreground">Belum ada jawaban.</p>
    <ScrollRegion v-else label="Tabel jawaban survei">
      <table class="w-full min-w-[640px] text-sm">
        <thead class="bg-muted/40 text-left">
          <tr>
            <th class="p-2 font-medium">Soal</th>
            <th class="p-2 font-medium">Teks saat dijawab</th>
            <th class="p-2 font-medium">Jawaban</th>
            <th class="p-2 font-medium">Waktu</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in answers" :key="a.questionId" class="border-t align-top">
            <td class="p-2 font-mono text-xs">{{ a.code }} v{{ a.version }}</td>
            <td class="p-2">{{ a.questionTextSnap }}</td>
            <td class="p-2">
              <template v-if="a.type === 'CHOICE'">
                <span class="font-medium">{{ a.choiceLetter }}</span>
                <span v-if="a.choiceText" class="text-muted-foreground">. {{ a.choiceText }}</span>
                <p v-if="a.otherText" class="mt-1 break-words">Isian: {{ a.otherText }}</p>
              </template>
              <span v-else class="font-medium">{{ a.value }}</span>
            </td>
            <td class="whitespace-nowrap p-2 text-xs">{{ formatWibDateTime(a.answeredAt) }}</td>
          </tr>
        </tbody>
      </table>
    </ScrollRegion>
  </DetailCard>
</template>
