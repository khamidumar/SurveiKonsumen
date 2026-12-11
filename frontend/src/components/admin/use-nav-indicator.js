import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

/**
 * Penanda menu aktif yang meluncur (satu elemen, hanya transform + height).
 * Posisi diukur dari `li[data-active="true"]` di dalam `listRef`.
 * - Pindah menu (`trigger` berubah): meluncur.
 * - Pengukuran pertama dan perubahan tata letak (ciut/besar sidebar, resize): langsung loncat,
 *   karena menu lain juga berpindah seketika; gerak baru aktif lagi setelah dua frame.
 */
export function useNavIndicator(listRef, trigger) {
  const top = ref(0);
  const height = ref(0);
  const visible = ref(false);
  const animate = ref(false);
  let observer = null;
  let raf = 0;

  function apply(nextTop, nextHeight, nextVisible) {
    if (top.value !== nextTop) top.value = nextTop;
    if (height.value !== nextHeight) height.value = nextHeight;
    if (visible.value !== nextVisible) visible.value = nextVisible;
  }

  function measure(withMotion) {
    const el = listRef.value?.querySelector('li[data-active="true"]');
    if (!el || el.offsetHeight === 0) {
      apply(top.value, height.value, false);
      return;
    }
    if (!withMotion) {
      animate.value = false;
      cancelAnimationFrame(raf);
      // Dua frame agar posisi baru tergambar tanpa transisi sebelum gerak diaktifkan lagi.
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => {
          animate.value = true;
        });
      });
    }
    apply(el.offsetTop, el.offsetHeight, true);
  }

  onMounted(() => {
    measure(false);
    if (typeof ResizeObserver !== 'undefined' && listRef.value) {
      observer = new ResizeObserver(() => measure(false));
      observer.observe(listRef.value);
    }
  });
  watch(trigger, () => nextTick(() => measure(animate.value)), { flush: 'post' });
  onBeforeUnmount(() => {
    observer?.disconnect();
    cancelAnimationFrame(raf);
  });

  return { top, height, visible, animate };
}
