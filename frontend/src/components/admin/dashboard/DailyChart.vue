<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';

import { DASHBOARD_DAY_OPTIONS } from '@survei/shared/constants.js';

/**
 * Responden per hari: kolom = daftar, garis + titik = selesai (satu sumbu, satuan sama).
 * Tooltip mengikuti pointer; angka lengkap ada di tabel sr-only untuk pembaca layar.
 */
const props = defineProps({
  /** [{ day: 'YYYY-MM-DD', registered, completed }] */
  daily: { type: Array, required: true },
  days: { type: Number, required: true },
  loading: { type: Boolean, default: false },
});
const emit = defineEmits(['update:days']);

// Lebar SVG = lebar kontainer (1 unit = 1 px) agar teks sumbu tetap 11 px di HP.
const W = ref(640);
const H = 200;
const PAD = { top: 12, right: 8, bottom: 26, left: 30 };
const plotW = computed(() => W.value - PAD.left - PAD.right);
const plotH = H - PAD.top - PAD.bottom;

const dateFmt = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const dayLabel = (day) => dateFmt.format(new Date(`${day}T00:00:00Z`));

const totals = computed(() =>
  props.daily.reduce(
    (t, d) => ({ registered: t.registered + d.registered, completed: t.completed + d.completed }),
    { registered: 0, completed: 0 },
  ),
);
const isEmpty = computed(() => totals.value.registered + totals.value.completed === 0);

/** Batas atas sumbu: kelipatan rapi agar garis bantu jatuh di angka bulat. */
const yMax = computed(() => {
  const peak = Math.max(4, ...props.daily.map((d) => Math.max(d.registered, d.completed)));
  const step = 10 ** Math.floor(Math.log10(peak));
  return Math.ceil(peak / (step / 2)) * (step / 2);
});
const yTicks = computed(() => [0, yMax.value / 2, yMax.value]);
const y = (v) => PAD.top + plotH - (v / yMax.value) * plotH;

const slot = computed(() => plotW.value / Math.max(1, props.daily.length));
const barW = computed(() => Math.max(2, slot.value * 0.6));
const cx = (i) => PAD.left + slot.value * i + slot.value / 2;

const bars = computed(() =>
  props.daily.map((d, i) => {
    const h = (d.registered / yMax.value) * plotH;
    return { key: d.day, x: cx(i) - barW.value / 2, y: PAD.top + plotH - h, h };
  }),
);
const linePath = computed(() =>
  props.daily.map((d, i) => `${i === 0 ? 'M' : 'L'}${cx(i)},${y(d.completed)}`).join(' '),
);
/** Satu label tanggal per ±56 px agar tidak bertabrakan. */
const labelEvery = computed(() =>
  Math.ceil(props.daily.length / Math.max(2, Math.floor(plotW.value / 56))),
);
const xLabels = computed(() =>
  props.daily
    .map((d, i) => ({ i, text: dayLabel(d.day) }))
    .filter(({ i }) => (props.daily.length - 1 - i) % labelEvery.value === 0),
);

const svg = ref(null);
const box = ref(null);
const observer =
  typeof ResizeObserver === 'undefined'
    ? null
    : new ResizeObserver(([entry]) => {
        const width = Math.round(entry.contentRect.width);
        if (width > 0) W.value = width;
      });
// Kontainer grafik baru ada setelah data tidak kosong, jadi amati setiap kali ia muncul.
watch(
  box,
  (el, old) => {
    if (old) observer?.unobserve(old);
    if (el) observer?.observe(el);
  },
  { flush: 'post' },
);
onBeforeUnmount(() => observer?.disconnect());

const active = ref(null);
function onPointer(event) {
  const rect = svg.value.getBoundingClientRect();
  const x = event.clientX - rect.left - PAD.left;
  const i = Math.floor(x / slot.value);
  active.value = i >= 0 && i < props.daily.length ? i : null;
}
const tip = computed(() => {
  if (active.value === null) return null;
  const d = props.daily[active.value];
  return { ...d, label: dayLabel(d.day), left: `${cx(active.value)}px` };
});
</script>

<template>
  <section class="rounded-xl border bg-card p-5 md:p-6" aria-labelledby="daily-title">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id="daily-title" class="text-base font-semibold">Responden per hari</h2>
        <p class="mt-0.5 text-xs text-muted-foreground">{{ days }} hari terakhir, waktu Jakarta</p>
      </div>
      <div
        class="inline-flex rounded-md border p-0.5 admin:border-transparent admin:shadow-nm-inset-sm"
        role="group"
        aria-label="Rentang hari"
      >
        <button
          v-for="opt in DASHBOARD_DAY_OPTIONS"
          :key="opt"
          type="button"
          :aria-pressed="days === opt"
          class="min-h-touch rounded px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          :class="
            days === opt
              ? 'bg-foreground text-background admin:bg-background admin:text-primary admin:shadow-nm-sm'
              : 'hover:bg-muted'
          "
          @click="emit('update:days', opt)"
        >
          {{ opt }} hari
        </button>
      </div>
    </div>

    <ul class="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
      <li class="flex items-center gap-2">
        <span class="h-3 w-3 rounded-sm bg-[var(--chart-registered)]" aria-hidden="true" />
        Daftar
        <span class="font-semibold tabular-nums">{{
          totals.registered.toLocaleString('id-ID')
        }}</span>
      </li>
      <li class="flex items-center gap-2">
        <span class="flex w-4 items-center" aria-hidden="true">
          <span class="h-0.5 w-full bg-[var(--chart-completed)]" />
        </span>
        Selesai
        <span class="font-semibold tabular-nums">{{
          totals.completed.toLocaleString('id-ID')
        }}</span>
      </li>
    </ul>

    <p
      v-if="isEmpty"
      class="mt-6 rounded-lg bg-muted px-4 py-8 text-center text-sm text-muted-foreground"
    >
      Belum ada responden dalam {{ days }} hari terakhir.
    </p>
    <div
      v-else
      ref="box"
      class="relative mt-3"
      :class="loading && 'opacity-60'"
      data-testid="daily-chart"
    >
      <svg
        ref="svg"
        :viewBox="`0 0 ${W} ${H}`"
        :height="H"
        class="block w-full touch-pan-y select-none"
        aria-hidden="true"
        @pointermove="onPointer"
        @pointerdown="onPointer"
        @pointerleave="active = null"
      >
        <g class="text-[11px]" fill="currentColor">
          <template v-for="t in yTicks" :key="t">
            <line
              :x1="PAD.left"
              :x2="W - PAD.right"
              :y1="y(t)"
              :y2="y(t)"
              class="stroke-border"
              stroke-width="1"
            />
            <text :x="PAD.left - 6" :y="y(t) + 3" text-anchor="end" class="fill-muted-foreground">
              {{ t.toLocaleString('id-ID') }}
            </text>
          </template>
          <text
            v-for="l in xLabels"
            :key="l.i"
            :x="cx(l.i)"
            :y="H - 6"
            text-anchor="middle"
            class="fill-muted-foreground"
          >
            {{ l.text }}
          </text>
        </g>
        <line
          v-if="tip"
          :x1="cx(active)"
          :x2="cx(active)"
          :y1="PAD.top"
          :y2="PAD.top + plotH"
          class="stroke-muted-foreground"
          stroke-width="1"
          stroke-dasharray="3 3"
        />
        <rect
          v-for="b in bars"
          :key="b.key"
          :x="b.x"
          :y="b.y"
          :width="barW"
          :height="b.h"
          rx="2"
          fill="var(--chart-registered)"
        />
        <path :d="linePath" fill="none" stroke="var(--chart-completed)" stroke-width="2" />
        <circle
          v-for="(d, i) in daily"
          :key="d.day"
          :cx="cx(i)"
          :cy="y(d.completed)"
          :r="active === i ? 5 : 3.5"
          fill="var(--chart-completed)"
          class="stroke-card"
          stroke-width="2"
        />
      </svg>
      <div
        v-if="tip"
        class="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md"
        :style="{ left: `clamp(4.5rem, ${tip.left}, calc(100% - 4.5rem))` }"
      >
        <p class="font-semibold">{{ tip.label }}</p>
        <p class="tabular-nums">Daftar {{ tip.registered }} · Selesai {{ tip.completed }}</p>
      </div>
    </div>

    <table class="sr-only">
      <caption>
        Responden per hari,
        {{
          days
        }}
        hari terakhir
      </caption>
      <thead>
        <tr>
          <th scope="col">Tanggal</th>
          <th scope="col">Daftar</th>
          <th scope="col">Selesai</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="d in daily" :key="d.day">
          <th scope="row">{{ dayLabel(d.day) }}</th>
          <td>{{ d.registered }}</td>
          <td>{{ d.completed }}</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>
