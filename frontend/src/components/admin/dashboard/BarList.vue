<script setup>
import { computed } from 'vue';

/**
 * Batang horizontal satu seri (judul panel = nama seri, jadi tanpa legenda). Nilai ditulis
 * sebagai teks di samping label, batang hanya penguat visual.
 */
const props = defineProps({
  /** [{ key, label, value, text?, hint? }] */
  items: { type: Array, required: true },
  /** Nilai 100% batang; default = nilai terbesar. */
  max: { type: Number, default: null },
  format: { type: Function, default: (v) => v.toLocaleString('id-ID') },
});

const scale = computed(() => props.max ?? Math.max(1, ...props.items.map((i) => i.value)));
const width = (v) => `${Math.max(0, Math.min(100, (v / scale.value) * 100))}%`;
</script>

<template>
  <ul class="space-y-3">
    <li v-for="(item, i) in items" :key="item.key">
      <div class="flex items-baseline justify-between gap-3 text-sm">
        <span class="min-w-0">{{ item.label }}</span>
        <span class="shrink-0 font-semibold tabular-nums">{{
          item.text ?? format(item.value)
        }}</span>
      </div>
      <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div
          class="bar-grow h-full rounded-full bg-[var(--chart-completed)]"
          :style="{ width: width(item.value), '--i': i }"
        />
      </div>
      <p v-if="item.hint" class="mt-1 text-xs text-muted-foreground">{{ item.hint }}</p>
    </li>
  </ul>
</template>
