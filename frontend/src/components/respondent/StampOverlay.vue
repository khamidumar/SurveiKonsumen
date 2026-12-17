<script setup>
import { onBeforeUnmount, onMounted } from 'vue';

/**
 * Stempel satu layar pada momen selesai. Menutup sendiri setelah `duration` ms, atau lebih
 * awal bila diketuk. Murni umpan balik: tidak menyimpan apa pun dan tidak menunggu jawaban.
 */
const props = defineProps({
  word: { type: String, required: true },
  message: { type: String, required: true },
  duration: { type: Number, default: 1600 },
});
const emit = defineEmits(['done']);

let timer = null;
let finished = false;

function finish() {
  if (finished) return;
  finished = true;
  clearTimeout(timer);
  emit('done');
}

const onKey = (event) => {
  if (event.key === 'Escape') finish();
};

onMounted(() => {
  timer = setTimeout(finish, props.duration);
  window.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => {
  clearTimeout(timer);
  window.removeEventListener('keydown', onKey);
});
</script>

<template>
  <button
    type="button"
    class="stamp-fade fixed inset-0 z-40 flex w-full flex-col items-center justify-center gap-7 bg-primary/95 p-6 text-center text-white"
    data-testid="stamp-overlay"
    @click="finish"
  >
    <span class="stamp-mark stamp-slam text-[clamp(46px,14vw,110px)]" aria-hidden="true">
      {{ word }}
    </span>
    <span class="grid max-w-xs gap-3" role="status">
      <span class="text-base font-bold leading-normal">{{ message }}</span>
      <span class="text-sm font-semibold">Ketuk untuk lanjut</span>
    </span>
  </button>
</template>
