<script setup>
import { ChevronDown } from '@lucide/vue';
import { ref } from 'vue';

import { cn } from '@/lib/utils.js';

import FieldStamp from './FieldStamp.vue';

/**
 * Dropdown native untuk form data diri. Native `<select>` dipilih karena pemilih bawaan HP
 * paling mudah dipakai untuk opsi berteks panjang dan otomatis aksesibel.
 */
const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  modelValue: { type: String, required: true },
  options: { type: Array, required: true }, // [{ value, label }]
  error: { type: String, default: '' },
  placeholder: { type: String, default: 'Pilih salah satu' },
  stamped: { type: Boolean, default: false },
});
const emit = defineEmits(['update:modelValue']);

const selectRef = ref(null);
defineExpose({ focus: () => selectRef.value?.focus() });
</script>

<template>
  <div>
    <label :for="props.id" class="mb-3.5 block text-sm font-extrabold leading-snug">
      {{ props.label }} <span class="text-destructive" aria-hidden="true">*</span>
    </label>
    <div class="relative">
      <select
        :id="props.id"
        ref="selectRef"
        :name="props.id"
        required
        :value="props.modelValue"
        :aria-invalid="Boolean(props.error)"
        :aria-describedby="props.error ? `${props.id}-error` : undefined"
        :class="
          cn(
            'flex min-h-[3.25rem] w-full cursor-pointer appearance-none border-[3px] py-2 pl-3 pr-10 text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            props.stamped ? 'bg-surface' : 'bg-background',
            props.error ? 'border-destructive' : 'border-input',
            props.modelValue ? 'text-foreground' : 'text-muted-foreground',
          )
        "
        @change="emit('update:modelValue', $event.target.value)"
      >
        <option value="" disabled>{{ props.placeholder }}</option>
        <option
          v-for="opt in props.options"
          :key="opt.value"
          :value="opt.value"
          class="text-foreground"
        >
          {{ opt.label }}
        </option>
      </select>
      <FieldStamp :show="props.stamped" />
      <ChevronDown
        class="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-foreground"
        aria-hidden="true"
      />
    </div>
    <p v-if="props.error" :id="`${props.id}-error`" class="mt-1.5 text-sm text-destructive">
      {{ props.error }}
    </p>
  </div>
</template>
