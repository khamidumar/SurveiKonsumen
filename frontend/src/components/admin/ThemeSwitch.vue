<script setup>
import { Moon, Sun } from '@lucide/vue';
import { computed, ref, watch } from 'vue';

import { useAdminUiStore } from '@/stores/admin-ui.js';

/**
 * Saklar tema terang/gelap: lintasan cekung dengan gelembung kaca yang bergeser ke sisi lain.
 * Ikon di gelembung = tema sekarang; label di lintasan = tema tujuan (tampil dari lebar sm).
 * Tetap satu <button> (aria-pressed = tema gelap aktif) supaya nama dan keyboard tidak berubah.
 * Gerak hanya transform/opacity dan mati di prefers-reduced-motion.
 */
const ui = useAdminUiStore();
const isDark = computed(() => ui.theme === 'dark');
// Teks tujuan terlihat dan termuat di nama aksesibel (WCAG 2.5.3).
const targetText = computed(() => (isDark.value ? 'Terang' : 'Gelap'));
const name = computed(() => `Ganti ke tema ${targetText.value.toLowerCase()}`);

// Gelembung melar sebentar tiap pergantian; kelas dilepas setelah animasinya selesai.
const moving = ref(false);
watch(isDark, () => {
  moving.value = true;
});
</script>

<template>
  <button
    type="button"
    class="theme-switch"
    :class="{ 'is-moving': moving }"
    :aria-pressed="isDark"
    :aria-label="name"
    :title="name"
    @click="ui.toggleTheme()"
  >
    <span class="ts-track" aria-hidden="true">
      <span class="ts-label">{{ targetText }}</span>
      <span class="ts-knob">
        <span class="ts-bubble" @animationend="moving = false">
          <Sun class="ts-icon ts-sun" />
          <Moon class="ts-icon ts-moon" />
        </span>
      </span>
    </span>
  </button>
</template>

<style scoped>
/* Ukuran dalam px: root font admin 12 px membuat rem lebih kecil dari perkiraan. */
.theme-switch {
  --w: 52px;
  --h: 26px;
  --k: 32px;
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 4px;
  border-radius: 999px;
  background: none;
  color: hsl(var(--foreground));
  cursor: pointer;
}
@media (min-width: 640px) {
  .theme-switch {
    --w: 84px;
    --h: 28px;
    --k: 34px;
  }
}
.theme-switch:focus-visible {
  outline: 2px solid hsl(var(--ring));
  outline-offset: 2px;
}
.ts-track {
  position: relative;
  display: block;
  width: var(--w);
  height: var(--h);
  border-radius: 999px;
  background: hsl(var(--background));
  box-shadow: var(--nm-inset-sm);
}
.ts-label {
  position: absolute;
  inset-block: 0;
  left: 11px;
  display: none;
  align-items: center;
  font-size: 12px;
  font-weight: 600;
}
@media (min-width: 640px) {
  .ts-label {
    display: flex;
  }
}
.theme-switch[aria-pressed='true'] .ts-label {
  left: auto;
  right: 11px;
}
/* Terang: gelembung di kanan (matahari). Gelap: di kiri (bulan). */
.ts-knob {
  position: absolute;
  top: calc((var(--h) - var(--k)) / 2);
  left: 0;
  width: var(--k);
  height: var(--k);
  transform: translateX(calc(var(--w) - var(--k)));
  transition: transform var(--motion-slow, 300ms) var(--motion-ease, ease-out);
}
.theme-switch[aria-pressed='true'] .ts-knob {
  transform: translateX(0);
}
.ts-bubble {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 50%;
  background:
    radial-gradient(circle at 30% 24%, var(--ts-glint), transparent 52%), hsl(var(--background));
  box-shadow: var(--nm-raised-sm);
}
/* Sorot melengkung di tepi kanan: kesan kaca cembung. */
.ts-bubble::after {
  content: '';
  position: absolute;
  inset: 2px;
  border: 1.5px solid transparent;
  border-right-color: var(--ts-rim);
  border-radius: 50%;
  transform: rotate(-8deg);
  pointer-events: none;
}
.is-moving .ts-bubble {
  animation: ts-stretch var(--motion-slow, 300ms) var(--motion-ease, ease-out);
}
@keyframes ts-stretch {
  40% {
    transform: scale(1.14, 0.94);
  }
}
.ts-icon {
  position: absolute;
  width: 16px;
  height: 16px;
  transition:
    opacity var(--motion-fast, 120ms) var(--motion-ease, ease-out),
    transform var(--motion-slow, 300ms) var(--motion-ease, ease-out);
}
.ts-sun {
  color: var(--ts-sun);
}
.ts-moon {
  color: hsl(var(--primary));
}
.theme-switch[aria-pressed='false'] .ts-moon,
.theme-switch[aria-pressed='true'] .ts-sun {
  opacity: 0;
  transform: rotate(-70deg) scale(0.6);
}
@media (prefers-reduced-motion: reduce) {
  .ts-knob,
  .ts-icon {
    transition: none;
  }
  .is-moving .ts-bubble {
    animation: none;
  }
}
</style>
