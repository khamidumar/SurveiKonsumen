<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';

/**
 * Angka yang menghitung naik satu kali saat pertama tampil, supaya mata tahu angka ini baru
 * tiba. Nilai akhir selalu dibacakan pembaca layar (sr-only) selama animasi berjalan, dan
 * dilewati penuh bila pengguna memilih reduced-motion.
 */
const props = defineProps({
  value: { type: Number, required: true },
  duration: { type: Number, default: 400 },
});

const display = ref(props.value);
const animating = ref(false);
let frame = 0;

const fmt = (n) => Math.round(n).toLocaleString('id-ID');
const easeOut = (t) => 1 - (1 - t) ** 3;

onMounted(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || props.value <= 0) return;
  const target = props.value;
  const start = performance.now();
  animating.value = true;
  display.value = 0;
  const tick = (now) => {
    const t = Math.min(1, (now - start) / props.duration);
    display.value = target * easeOut(t);
    if (t < 1) frame = requestAnimationFrame(tick);
    else animating.value = false;
  };
  frame = requestAnimationFrame(tick);
});

onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<template>
  <span class="tabular-nums">
    <template v-if="animating">
      <span class="sr-only">{{ fmt(props.value) }}</span>
      <span aria-hidden="true">{{ fmt(display) }}</span>
    </template>
    <template v-else>{{ fmt(props.value) }}</template>
  </span>
</template>
