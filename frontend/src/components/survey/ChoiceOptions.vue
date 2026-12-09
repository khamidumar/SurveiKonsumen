<script setup>
import { CHOICE_LETTERS } from '@survei/shared/constants.js';
import { nextTick, ref } from 'vue';

import { cn } from '@/lib/utils.js';

const props = defineProps({
  labelledby: { type: String, required: true },
  options: { type: Array, required: true },
  modelValue: { type: Number, default: undefined },
  invalid: { type: Boolean, default: false },
});
const emit = defineEmits(['select']);
const buttons = ref([]);

const isTabStop = (value) =>
  props.modelValue === value || (props.modelValue === undefined && value === 1);

/** Pilih lalu pindahkan fokus ke opsi itu (pola radiogroup WAI-ARIA). */
async function selectAndFocus(value) {
  emit('select', value);
  await nextTick();
  buttons.value[value - 1]?.focus();
}

function onKeydown(event) {
  const count = props.options.length;
  const letter = CHOICE_LETTERS.indexOf(event.key.toUpperCase());
  if (event.key.length === 1 && letter !== -1 && letter < count) {
    event.preventDefault();
    selectAndFocus(letter + 1);
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
    event.preventDefault();
    selectAndFocus(((props.modelValue ?? 0) % count) + 1);
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
    event.preventDefault();
    const current = props.modelValue ?? 1;
    selectAndFocus(current === 1 ? count : current - 1);
  }
}
</script>

<template>
  <div
    role="radiogroup"
    :aria-labelledby="labelledby"
    aria-required="true"
    :aria-invalid="invalid || undefined"
    class="flex flex-col gap-2"
    @keydown="onKeydown"
  >
    <button
      v-for="(text, index) in options"
      :key="index"
      ref="buttons"
      type="button"
      role="radio"
      :aria-checked="modelValue === index + 1"
      :tabindex="isTabStop(index + 1) ? 0 : -1"
      :class="
        cn(
          'flex min-h-12 w-full items-start gap-3 rounded-md border px-3 py-2.5 text-left text-[0.9375rem] leading-snug transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          modelValue === index + 1
            ? 'border-primary bg-accent text-foreground'
            : 'border-border bg-background text-foreground hover:border-input hover:bg-surface active:bg-muted',
        )
      "
      @click="emit('select', index + 1)"
    >
      <span
        aria-hidden="true"
        :class="
          cn(
            'flex size-7 shrink-0 items-center justify-center rounded-md border text-xs font-semibold',
            modelValue === index + 1
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-input bg-background text-muted-foreground',
          )
        "
      >
        {{ CHOICE_LETTERS[index] }}
      </span>
      <span class="pt-[3px]">
        <span class="sr-only">{{ CHOICE_LETTERS[index] }}. </span>{{ text }}
      </span>
    </button>
  </div>
</template>
