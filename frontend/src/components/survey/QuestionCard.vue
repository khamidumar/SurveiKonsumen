<script setup>
import { cn } from '@/lib/utils.js';

import LikertPills from './LikertPills.vue';

const props = defineProps({
  question: { type: Object, required: true },
  value: { type: Number, default: undefined },
  missing: { type: Boolean, default: false },
  shaking: { type: Boolean, default: false },
  saveState: { type: String, default: undefined },
});
const emit = defineEmits(['select']);
const labelId = `q-label-${props.question.id}`;
</script>

<template>
  <section
    :data-question-id="question.id"
    :aria-labelledby="labelId"
    :class="
      cn(
        'rounded-2xl border bg-card p-4 shadow-sm transition-colors sm:p-5',
        missing ? 'border-destructive ring-2 ring-destructive/30' : 'border-border',
        shaking && 'animate-[shake_0.35s_ease-in-out]',
      )
    "
  >
    <div class="flex items-start justify-between gap-3">
      <p class="text-xs font-medium text-muted-foreground">Soal {{ question.number }}</p>
      <div class="min-h-5 text-xs text-muted-foreground" aria-live="polite">
        <template v-if="saveState === 'saving'">Menyimpan...</template>
        <span v-else-if="saveState === 'saved'" class="text-emerald-700">Tersimpan</span>
        <span v-else-if="saveState === 'error'" class="text-destructive">Gagal menyimpan</span>
      </div>
    </div>

    <p :id="labelId" class="mt-2 text-base font-medium leading-relaxed">{{ question.text }}</p>

    <div class="mt-4">
      <LikertPills
        :labelledby="labelId"
        :labels="question.labels"
        :model-value="value"
        :invalid="missing"
        @select="emit('select', $event)"
      />
    </div>

    <p v-if="missing" class="mt-3 text-xs text-destructive" role="status">Soal ini belum diisi.</p>
  </section>
</template>
