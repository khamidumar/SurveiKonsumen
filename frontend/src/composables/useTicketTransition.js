import { readonly, ref } from 'vue';

/** Lama karcis utuh di layar (masuk + digunting), lalu lama dua potongannya jatuh. */
export const HOLD_MS = 880;
export const TEAR_MS = 620;

// Satu keadaan untuk seluruh aplikasi: karcis melintasi /mulai → /petunjuk, jadi dirender App.vue.
const phase = ref(null);
let skipped = false;
let release = null;

function wait(ms) {
  if (skipped) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(done, ms);
    function done() {
      clearTimeout(timer);
      release = null;
      resolve();
    }
    release = done;
  });
}

function skip() {
  skipped = true;
  release?.();
}

/**
 * Tampilkan karcis, jalankan `navigate` di baliknya, lalu sobek untuk membuka halaman tujuan.
 * Murni tampilan: data sudah tersimpan sebelum ini dipanggil.
 */
async function play(navigate) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    await navigate();
    return;
  }
  skipped = false;
  phase.value = 'hold';
  try {
    await wait(HOLD_MS);
    await navigate();
    phase.value = 'tear';
    await wait(TEAR_MS);
  } finally {
    phase.value = null;
  }
}

export function useTicketTransition() {
  return { phase: readonly(phase), play, skip };
}
