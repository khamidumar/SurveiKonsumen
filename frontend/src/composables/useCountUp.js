import { onBeforeUnmount, ref, watch } from 'vue';

import { prefersReducedMotion } from '@/lib/likert.js';

/**
 * Angka tampilan yang bergerak halus (≤ 300 ms) ke nilai sumber. Tanpa animasi bila
 * pengguna memilih `prefers-reduced-motion`. Nilai bulat (Rupiah).
 */
export function useCountUp(source, { duration = 300 } = {}) {
  const display = ref(source.value ?? 0);
  let frame = null;

  watch(source, (to, from) => {
    cancelAnimationFrame(frame);
    if (to === undefined || to === null) return;
    if (prefersReducedMotion() || from === undefined || from === null) {
      display.value = to;
      return;
    }
    const start = performance.now();
    const origin = display.value;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      display.value = Math.round(origin + (to - origin) * t);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  });

  onBeforeUnmount(() => cancelAnimationFrame(frame));
  return display;
}
