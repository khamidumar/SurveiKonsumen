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
      <!-- Di bawah 400 px garis disembunyikan: label "Belanja" butuh tempat di samping kode lanjut. -->
      <span
        v-if="i > 0"
        class="hidden h-[3px] w-2 bg-primary min-[400px]:block sm:w-4"
        aria-hidden="true"
      />
      <span
        aria-hidden="true"
        :class="[
          'grid size-[1.625rem] shrink-0 place-items-center border-[3px] border-primary text-xs font-extrabold',
          stateOf(i) === 'done' && 'bg-primary text-primary-foreground',
          stateOf(i) === 'now' && 'bg-[hsl(var(--stamp-gold))] text-primary',
          stateOf(i) === 'next' && 'bg-background text-primary',
        ]"
      >
        <Check v-if="stateOf(i) === 'done'" class="size-3" :stroke-width="3" />
        <template v-else>{{ i + 1 }}</template>
      </span>
      <span
        :class="
          stateOf(i) === 'now'
            ? 'font-extrabold uppercase text-foreground'
            : 'sr-only text-muted-foreground sm:not-sr-only'
        "
      >
        {{ label }}<span v-if="stateOf(i) === 'done'" class="sr-only"> (selesai)</span>
      </span>
    </li>
  </ol>
</template>
