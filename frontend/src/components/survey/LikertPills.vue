<script setup>
import { LIKERT_VALUES, likertLabel } from '@/lib/likert.js';
import { cn } from '@/lib/utils.js';

const props = defineProps({
  labelledby: { type: String, required: true },
  labels: { type: Object, default: null },
  modelValue: { type: Number, default: undefined },
  invalid: { type: Boolean, default: false },
});
const emit = defineEmits(['select']);

function onKeydown(event) {
  const { key } = event;
  if (key >= '1' && key <= '6') {
    event.preventDefault();
    emit('select', Number(key));
  } else if (key === 'ArrowRight' || key === 'ArrowDown') {
    event.preventDefault();
    emit('select', Math.min(6, (props.modelValue ?? 0) + 1));
  } else if (key === 'ArrowLeft' || key === 'ArrowUp') {
    event.preventDefault();
    emit('select', Math.max(1, (props.modelValue ?? 7) - 1));
  }
}
</script>

<template>
  <div>
    <div
      role="radiogroup"
      :aria-labelledby="labelledby"
      aria-required="true"
      :aria-invalid="invalid || undefined"
      class="grid grid-cols-6 gap-2"
      @keydown="onKeydown"
    >
      <button
        v-for="value in LIKERT_VALUES"
        :key="value"
        type="button"
        role="radio"
        :aria-checked="modelValue === value"
        :aria-label="`${value} - ${likertLabel(labels, value)}`"
        :tabindex="modelValue === value || (modelValue === undefined && value === 1) ? 0 : -1"
        :class="
          cn(
            'flex min-h-12 min-w-12 items-center justify-center rounded-xl border text-sm font-semibold transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            modelValue === value
              ? 'border-primary bg-primary text-primary-foreground shadow-sm'
              : 'border-input bg-background text-foreground hover:bg-muted',
          )
        "
        @click="emit('select', value)"
      >
        {{ value }}
      </button>
    </div>
    <div
      class="mt-2 flex items-start justify-between gap-2 text-[11px] leading-snug text-muted-foreground sm:text-xs"
    >
      <span class="max-w-[45%]">{{ likertLabel(labels, 1) }}</span>
      <span class="max-w-[45%] text-right">{{ likertLabel(labels, 6) }}</span>
    </div>
  </div>
</template>
