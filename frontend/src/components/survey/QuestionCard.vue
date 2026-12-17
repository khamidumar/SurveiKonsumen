<script setup>
import { isAnswerComplete, isOtherSelected } from '@survei/shared/survey-pages.js';
import { computed } from 'vue';

import { cn } from '@/lib/utils.js';

import ChoiceOptions from './ChoiceOptions.vue';
import LikertPills from './LikertPills.vue';
import OtherTextField from './OtherTextField.vue';
import QuestionImage from './QuestionImage.vue';

const props = defineProps({
  question: { type: Object, required: true },
  /** `{ value, otherText }` atau undefined bila belum dijawab. */
  answer: { type: Object, default: undefined },
  missing: { type: Boolean, default: false },
  shaking: { type: Boolean, default: false },
  saveState: { type: String, default: undefined },
});
const emit = defineEmits(['select', 'other-text', 'other-blur']);
const labelId = `q-label-${props.question.id}`;
const isChoice = computed(() => props.question.type === 'CHOICE');
const otherOpen = computed(() => isOtherSelected(props.question, props.answer));
/** Kosong karena isian "lain" belum ditulis (pilihan sudah ada). */
const otherMissing = computed(() => props.missing && otherOpen.value);
</script>

<template>
  <section
    :data-question-id="question.id"
    :aria-labelledby="labelId"
    :class="
      cn(
        'border-[3px] px-2 py-3 transition-colors min-[480px]:p-4 sm:px-5',
        isAnswerComplete(question, answer) ? 'bg-surface' : 'bg-card',
        missing ? 'border-destructive shadow-[5px_5px_0_hsl(var(--destructive))]' : 'border-border',
        shaking && 'animate-[shake_0.35s_ease-in-out]',
      )
    "
  >
    <div class="flex items-start justify-between gap-3">
      <p class="text-xs font-extrabold uppercase">
        Soal {{ question.number }}<span v-if="isChoice"> · pilih satu</span>
      </p>
      <div class="min-h-5 text-xs text-muted-foreground" aria-live="polite">
        <template v-if="saveState === 'saving'">Menyimpan...</template>
        <span v-else-if="saveState === 'saved'" class="font-extrabold text-emerald-800"
          >Tersimpan</span
        >
        <span v-else-if="saveState === 'error'" class="font-extrabold text-destructive"
          >Gagal menyimpan</span
        >
      </div>
    </div>

    <p :id="labelId" class="mt-1.5 text-base font-semibold leading-normal">{{ question.text }}</p>
    <QuestionImage
      v-if="question.imageUrl"
      :src="question.imageUrl"
      :alt="question.imageAlt || `Gambar untuk soal ${question.number}`"
    />

    <div class="mt-3.5">
      <ChoiceOptions
        v-if="isChoice"
        :labelledby="labelId"
        :options="question.options ?? []"
        :model-value="answer?.value"
        :invalid="missing && !otherMissing"
        @select="emit('select', $event)"
      />
      <LikertPills
        v-else
        :labelledby="labelId"
        :labels="question.labels"
        :model-value="answer?.value"
        :invalid="missing"
        @select="emit('select', $event)"
      />
      <OtherTextField
        v-if="otherOpen"
        :question-id="question.id"
        :model-value="answer?.otherText ?? ''"
        :invalid="otherMissing"
        @update:model-value="emit('other-text', $event)"
        @blur="emit('other-blur')"
      />
    </div>

    <p v-if="missing && !otherMissing" class="mt-3 text-xs text-destructive" role="status">
      Soal ini belum diisi.
    </p>
  </section>
</template>
