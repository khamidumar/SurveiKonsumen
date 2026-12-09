<script setup>
import { Check } from '@lucide/vue';

/**
 * Penanda tiga tahap responden (Data diri → Survei → Belanja). Dipakai di header semua
 * tahap dan di beranda sebagai motif yang sama. Di layar sempit hanya tahap aktif yang
 * berlabel; tahap lain cukup angka/centang (labelnya tetap dibacakan pembaca layar).
 */
const props = defineProps({
  /** 1 = data diri, 2 = survei, 3 = belanja, 4 = semua selesai. */
  current: { type: Number, required: true },
});

const STEPS = ['Data diri', 'Survei', 'Belanja'];
const stateOf = (index) => {
  const n = index + 1;
  if (n < props.current) return 'done';
  return n === props.current ? 'now' : 'next';
};
</script>

<template>
  <ol class="flex min-w-0 items-center gap-1.5 text-xs" aria-label="Tahap pengisian">
    <li
      v-for="(label, i) in STEPS"
      :key="label"
      class="flex items-center gap-1.5 whitespace-nowrap"
      :aria-current="stateOf(i) === 'now' ? 'step' : undefined"
    >
      <span v-if="i > 0" class="h-px w-3 bg-input sm:w-5" aria-hidden="true" />
      <span
        aria-hidden="true"
        :class="[
          'grid size-5 shrink-0 place-items-center rounded-full border text-[11px] font-bold',
          stateOf(i) === 'done' && 'border-foreground bg-foreground text-background',
          stateOf(i) === 'now' && 'border-primary bg-primary text-primary-foreground',
          stateOf(i) === 'next' && 'border-input bg-background text-muted-foreground',
        ]"
      >
        <Check v-if="stateOf(i) === 'done'" class="size-3" :stroke-width="3" />
        <template v-else>{{ i + 1 }}</template>
      </span>
      <span
        :class="
          stateOf(i) === 'now'
            ? 'font-bold text-foreground'
            : 'sr-only text-muted-foreground sm:not-sr-only'
        "
      >
        {{ label }}<span v-if="stateOf(i) === 'done'" class="sr-only"> (selesai)</span>
      </span>
    </li>
  </ol>
</template>
