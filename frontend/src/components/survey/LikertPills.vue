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
      class="grid grid-cols-6 gap-1 min-[480px]:gap-1.5 sm:gap-2"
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
            'flex min-h-12 min-w-0 items-center justify-center border-[3px] text-base font-extrabold transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            modelValue === value
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-input bg-background text-foreground hover:bg-muted active:bg-muted',
          )
        "
        @click="emit('select', value)"
      >
        {{ value }}
      </button>
    </div>
    <div
      class="mt-1.5 flex items-start justify-between gap-2 text-xs leading-snug text-muted-foreground"
    >
      <span class="max-w-[45%]">{{ likertLabel(labels, 1) }}</span>
      <span class="max-w-[45%] text-right">{{ likertLabel(labels, 6) }}</span>
    </div>
    <!-- Umpan balik terbaca untuk mata; pembaca layar sudah mendapat label lewat aria-label. -->
    <p class="mt-2 min-h-5 text-[0.8125rem] text-muted-foreground" aria-hidden="true">
      <template v-if="modelValue">
        Pilihan Anda: <b class="text-primary">{{ likertLabel(labels, modelValue) }}</b>
      </template>
      <template v-else>Belum dipilih</template>
    </p>
  </div>
</template>
