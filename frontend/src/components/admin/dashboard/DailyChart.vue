<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';

import { DASHBOARD_DAY_OPTIONS } from '@survei/shared/constants.js';

import { monotonePath, niceTicks } from '@/lib/chart-scale.js';

/**
 * Responden per hari: area lembut = daftar, garis = selesai (satu sumbu, satuan sama).
 * Sumbu hanya bilangan bulat; titik hanya di puncak dan hari aktif. Tooltip mengikuti pointer
 * atau panah kiri/kanan; angka lengkap ada di tabel sr-only untuk pembaca layar.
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
// Ruang atas (top) disisakan untuk tooltip agar tidak menutupi garis.
const H = 236;
const PAD = { top: 46, right: 10, bottom: 28, left: 30 };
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

const scale = computed(() =>
  niceTicks(Math.max(0, ...props.daily.map((d) => Math.max(d.registered, d.completed)))),
);
const yTicks = computed(() => scale.value.ticks);
const y = (v) => PAD.top + plotH - (v / scale.value.max) * plotH;

const slot = computed(() => plotW.value / Math.max(1, props.daily.length));
const cx = (i) => PAD.left + slot.value * i + slot.value / 2;

const baseY = PAD.top + plotH;
const registeredPts = computed(() => props.daily.map((d, i) => [cx(i), y(d.registered)]));
const completedPts = computed(() => props.daily.map((d, i) => [cx(i), y(d.completed)]));
const registeredLine = computed(() => monotonePath(registeredPts.value));
const registeredArea = computed(() => {
  const n = props.daily.length;
  if (n === 0) return '';
  return `${registeredLine.value} L${cx(n - 1)},${baseY} L${cx(0)},${baseY} Z`;
});
const completedLine = computed(() => monotonePath(completedPts.value));
/** Titik hanya di hari penyelesaian tertinggi (bila ada), bukan di tiap hari. */
const peakIndex = computed(() => {
  const best = Math.max(0, ...props.daily.map((d) => d.completed));
  return best > 0 ? props.daily.findIndex((d) => d.completed === best) : -1;
});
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
/** Panah kiri/kanan memindahkan hari aktif; Escape menutup tooltip. */
function onKey(event) {
  const last = props.daily.length - 1;
  if (event.key === 'ArrowLeft') active.value = Math.max(0, (active.value ?? last + 1) - 1);
  else if (event.key === 'ArrowRight') active.value = Math.min(last, (active.value ?? -1) + 1);
  else if (event.key === 'Home') active.value = 0;
  else if (event.key === 'End') active.value = last;
  else if (event.key === 'Escape') active.value = null;
  else return;
  event.preventDefault();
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
        <span
          class="h-3 w-3 rounded-sm border border-[var(--chart-registered)]"
          style="background: color-mix(in srgb, var(--chart-registered) 30%, transparent)"
          aria-hidden="true"
        />
        Daftar
        <span class="font-semibold tabular-nums">{{
          totals.registered.toLocaleString('id-ID')
        }}</span>
      </li>
      <li class="flex items-center gap-2">
        <span class="flex w-4 items-center" aria-hidden="true">
          <span class="h-[3px] w-full rounded-full bg-[var(--chart-completed)]" />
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
      class="relative mt-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      :class="loading && 'opacity-60'"
      data-testid="daily-chart"
      tabindex="0"
      role="group"
      aria-label="Grafik responden per hari. Gunakan panah kiri dan kanan untuk melihat angka tiap hari."
      @keydown="onKey"
      @blur="active = null"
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
              :stroke-dasharray="t === 0 ? undefined : '2 4'"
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
          :y2="baseY"
          class="stroke-muted-foreground"
          stroke-width="1"
          stroke-dasharray="3 3"
        />
        <path :d="registeredArea" fill="var(--chart-registered)" fill-opacity="0.2" />
        <path :d="registeredLine" fill="none" stroke="var(--chart-registered)" stroke-width="1.5" />
        <path
          :d="completedLine"
          fill="none"
          stroke="var(--chart-completed)"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <template v-for="(d, i) in daily" :key="d.day">
          <circle
            v-if="i === peakIndex || i === active"
            :cx="cx(i)"
            :cy="y(d.completed)"
            r="4.5"
            fill="var(--chart-completed)"
            class="stroke-card"
            stroke-width="2"
          />
        </template>
      </svg>
      <div
        v-if="tip"
        class="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md admin:rounded-xl admin:border-transparent admin:shadow-nm-sm"
        :style="{ left: `clamp(4.5rem, ${tip.left}, calc(100% - 4.5rem))` }"
      >
        <p class="font-semibold">{{ tip.label }}</p>
        <p class="tabular-nums">Daftar {{ tip.registered }} · Selesai {{ tip.completed }}</p>
      </div>
    </div>

    <p class="sr-only" role="status" aria-live="polite">
      <template v-if="tip"
        >{{ tip.label }}: daftar {{ tip.registered }}, selesai {{ tip.completed }}</template
      >
    </p>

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
