<script setup>
import { TYPE_KEYS } from '@survei/shared/profile/aggregate.js';
import { computed, ref } from 'vue';

/**
 * Sebaran tipe pembeli: cincin + daftar. Semua angka tetap tertulis di daftar, cincin hanya
 * penguat visual (aria-hidden). Warna mengikuti urutan TYPE_KEYS agar tipe yang sama selalu
 * berwarna sama walau filter mengubah urutan tampil.
 */
const props = defineProps({
  /** [{ key, label, count, percent }] sudah terurut dan hanya yang count > 0 */
  items: { type: Array, required: true },
  total: { type: Number, required: true },
});

const RADIUS = 52;
const CIRC = 2 * Math.PI * RADIUS;
const GAP = 4;

const active = ref(null);
const fmt = (n) => n.toLocaleString('id-ID');
const colorOf = (key) => `var(--chart-type-${TYPE_KEYS.indexOf(key) + 1})`;

const segments = computed(() => {
  const gap = props.items.length > 1 ? GAP : 0;
  let offset = 0;
  return props.items.map((item) => {
    const len = (item.count / props.total) * CIRC;
    const seg = {
      key: item.key,
      color: colorOf(item.key),
      dash: `${Math.max(len - gap, 1)} ${CIRC}`,
      offset: -offset,
    };
    offset += len;
    return seg;
  });
});

const activeItem = computed(() => props.items.find((i) => i.key === active.value) ?? null);

const summary = computed(() =>
  props.items.map((i) => `${i.label} ${i.percent} persen`).join(', '),
);
</script>

<template>
  <div
    class="grid justify-items-center gap-5 md:grid-cols-[12rem_minmax(0,1fr)] md:items-center md:justify-items-stretch md:gap-8"
  >
    <div class="relative aspect-square w-48 max-w-full" aria-hidden="true">
      <svg viewBox="0 0 140 140" class="donut-ring block size-full -rotate-90">
        <circle cx="70" cy="70" :r="RADIUS" fill="none" stroke="hsl(var(--muted))" stroke-width="15" />
        <circle
          v-for="seg in segments"
          :key="seg.key"
          cx="70"
          cy="70"
          :r="RADIUS"
          fill="none"
          stroke-width="15"
          class="donut-seg"
          :class="{ 'is-dim': active !== null && active !== seg.key }"
          :stroke="seg.color"
          :stroke-dasharray="seg.dash"
          :stroke-dashoffset="seg.offset"
          @mouseenter="active = seg.key"
          @mouseleave="active = null"
        />
      </svg>
      <div class="donut-center pointer-events-none absolute inset-0 grid place-content-center px-9 text-center">
        <template v-if="activeItem">
          <span class="text-3xl font-bold leading-tight tabular-nums">{{ activeItem.percent }}%</span>
          <span class="text-xs leading-snug">{{ activeItem.label }}</span>
          <span class="text-xs text-muted-foreground">{{ fmt(activeItem.count) }} responden</span>
        </template>
        <template v-else>
          <span class="text-3xl font-bold leading-tight tabular-nums">{{ fmt(total) }}</span>
          <span class="text-xs text-muted-foreground">responden</span>
        </template>
      </div>
    </div>

    <ul class="w-full divide-y divide-border" :aria-label="`Sebaran tipe pembeli: ${summary}`">
      <li
        v-for="item in items"
        :key="item.key"
        class="donut-row grid grid-cols-[0.75rem_minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 rounded-lg px-2.5 py-3"
        :class="{ 'is-active': active === item.key, 'is-dim': active !== null && active !== item.key }"
        @mouseenter="active = item.key"
        @mouseleave="active = null"
      >
        <span
          class="size-3 self-center rounded-[4px]"
          :style="{ background: colorOf(item.key) }"
          aria-hidden="true"
        />
        <span class="min-w-0 text-sm">{{ item.label }}</span>
        <span class="text-base font-bold tabular-nums">{{ item.percent }}%</span>
        <span class="col-span-2 col-start-2 text-xs text-muted-foreground">
          {{ fmt(item.count) }} responden
        </span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.donut-seg,
.donut-row {
  transition:
    opacity var(--motion-base, 200ms) var(--motion-ease, ease-out),
    background-color var(--motion-base, 200ms) var(--motion-ease, ease-out);
}
/* Filter berubah: irisan bergeser ke ukuran baru, bukan loncat. */
.donut-seg {
  transition:
    opacity var(--motion-base, 200ms) var(--motion-ease, ease-out),
    stroke-dasharray var(--motion-slow, 300ms) var(--motion-ease, ease-out),
    stroke-dashoffset var(--motion-slow, 300ms) var(--motion-ease, ease-out);
}
.donut-seg.is-dim {
  opacity: 0.25;
}
.donut-row.is-active {
  background-color: hsl(var(--muted));
}
.donut-row.is-dim {
  opacity: 0.5;
}
.donut-ring {
  animation: donut-in var(--motion-slow, 300ms) var(--motion-ease, ease-out) backwards;
}
@keyframes donut-in {
  from {
    opacity: 0;
    transform: rotate(-120deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .donut-ring {
    animation: none;
  }
  .donut-seg,
  .donut-row {
    transition: none;
  }
}
</style>
