<script setup>
import { OTHER_TEXT_MAX } from '@survei/shared/constants.js';
import { computed } from 'vue';

import { cn } from '@/lib/utils.js';

const props = defineProps({
  questionId: { type: String, required: true },
  modelValue: { type: String, default: '' },
  invalid: { type: Boolean, default: false },
});
const emit = defineEmits(['update:modelValue', 'blur']);
const fieldId = computed(() => `other-${props.questionId}`);
const hintId = computed(() => `other-hint-${props.questionId}`);
const length = computed(() => (props.modelValue ?? '').length);
</script>

<template>
  <div class="mt-3 space-y-1.5">
    <label :for="fieldId" class="text-sm font-medium">Tuliskan jawaban lain Anda</label>
    <textarea
      :id="fieldId"
      data-other-text
      rows="2"
      :maxlength="OTHER_TEXT_MAX"
      :value="modelValue"
      :aria-invalid="invalid || undefined"
      :aria-describedby="hintId"
      :class="
        cn(
          'block w-full resize-y rounded-xl border bg-background px-3 py-2 text-base leading-relaxed sm:text-sm',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          invalid ? 'border-destructive' : 'border-input',
        )
      "
      @input="emit('update:modelValue', $event.target.value)"
      @blur="emit('blur')"
    />
    <div :id="hintId" class="flex justify-between gap-3 text-xs">
      <span :class="invalid ? 'text-destructive' : 'text-muted-foreground'">
        {{ invalid ? 'Jawaban lain wajib diisi.' : 'Wajib diisi bila memilih opsi ini.' }}
      </span>
      <span class="tabular-nums text-muted-foreground">{{ length }}/{{ OTHER_TEXT_MAX }}</span>
    </div>
  </div>
</template>
