<script setup>
/**
 * Panel yang membuka dan menutup dengan transisi tinggi + pudar (200 ms). Tanpa ini, panel
 * `v-if` muncul mendadak dan mendorong isi di bawahnya. Hanya height dan opacity yang berubah;
 * di mode "kurangi animasi" panel langsung muncul. Emit `opened` setelah selesai terbuka
 * (waktu yang tepat untuk memindahkan fokus).
 *
 * Pembungkus memakai -mx-4/-mb-4 + px-4/pb-4 (impas) agar bayangan panel tidak terpotong oleh
 * overflow-hidden selama animasi, dan pt-6 menggantikan jarak `space-y-6` supaya ikut teranimasi
 * (jarak margin biasa akan melompat).
 */
defineProps({
  open: { type: Boolean, required: true },
});
const emit = defineEmits(['opened']);

const DURATION_MS = 200;
const EASE = 'cubic-bezier(0.2, 0, 0, 1)';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function animate(el, done, from, to, opacityTo) {
  if (reduced()) {
    done();
    return;
  }
  el.style.overflow = 'hidden';
  el.style.height = `${from}px`;
  el.style.opacity = opacityTo === 1 ? '0' : '1';
  void el.offsetHeight; // paksa reflow supaya titik awal tercatat
  el.style.transition = `height ${DURATION_MS}ms ${EASE}, opacity ${DURATION_MS}ms ${EASE}`;
  el.style.height = `${to}px`;
  el.style.opacity = String(opacityTo);
  setTimeout(done, DURATION_MS);
}
const onEnter = (el, done) => animate(el, done, 0, el.scrollHeight, 1);
const onLeave = (el, done) => animate(el, done, el.offsetHeight, 0, 0);
function reset(el) {
  ['height', 'overflow', 'opacity', 'transition'].forEach((p) => el.style.removeProperty(p));
}
function afterEnter(el) {
  reset(el);
  emit('opened');
}
</script>

<template>
  <Transition
    :css="false"
    @enter="onEnter"
    @after-enter="afterEnter"
    @enter-cancelled="reset"
    @leave="onLeave"
    @after-leave="reset"
    @leave-cancelled="reset"
  >
    <div v-if="open" class="-mx-4 !mt-0 -mb-4 px-4 pb-4">
      <div class="pt-6"><slot /></div>
    </div>
  </Transition>
</template>
