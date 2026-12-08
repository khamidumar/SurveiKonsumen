<script setup>
import { computed } from 'vue';

import BarList from './BarList.vue';

const props = defineProps({
  /** { registered, surveyDone, cartFilled, completed } */
  funnel: { type: Object, required: true },
});

const STAGES = [
  ['registered', 'Daftar'],
  ['surveyDone', 'Selesai survei'],
  ['cartFilled', 'Mengisi keranjang'],
  ['completed', 'Checkout'],
];

const pct = (part, whole) => (whole === 0 ? 0 : Math.round((part / whole) * 100));

const items = computed(() =>
  STAGES.map(([key, label], i) => {
    const value = props.funnel[key];
    const prev = i === 0 ? null : props.funnel[STAGES[i - 1][0]];
    const stopped = prev === null ? 0 : prev - value;
    return {
      key,
      label,
      value,
      text: `${value.toLocaleString('id-ID')} (${pct(value, props.funnel.registered)}%)`,
      hint:
        prev === null || stopped <= 0
          ? null
          : `${stopped.toLocaleString('id-ID')} berhenti sebelum tahap ini (${pct(stopped, prev)}%)`,
    };
  }),
);
</script>

<template>
  <section class="rounded-xl border bg-card p-5 md:p-6" aria-labelledby="funnel-title">
    <h2 id="funnel-title" class="text-base font-semibold">Tahap pengisian</h2>
    <p class="mt-0.5 text-xs text-muted-foreground">
      Persen dari semua yang mendaftar. Termasuk yang masih mengisi.
    </p>
    <p
      v-if="funnel.registered === 0"
      class="mt-6 rounded-lg bg-muted px-4 py-8 text-center text-sm text-muted-foreground"
    >
      Belum ada responden.
    </p>
    <BarList v-else class="mt-5" :items="items" :max="funnel.registered" data-testid="funnel" />
  </section>
</template>
