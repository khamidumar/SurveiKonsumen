<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';

import { claimStamp } from '@/lib/stamp.js';

/**
 * Animasi pembuka beranda: paket jatuh, debu dan serpihan kertas, lalu kardus terbuka.
 * Sekali per tab, bisa dilewati dengan ketukan atau Escape, dan tidak dirender sama sekali
 * saat pengguna meminta kurangi gerakan. Murni hiasan: beranda sudah siap di baliknya.
 */
const DURATION_MS = 2250;

const DUST = [
  [-9.5, -1.5, 4.5],
  [-7, -3.5, 3.2],
  [-4, -0.5, 2.6],
  [4, -0.8, 2.8],
  [7, -3.2, 3.4],
  [9.5, -1.2, 4.3],
].map(([x, y, size]) => ({ '--x': `${x}rem`, '--y': `${y}rem`, '--s': `${size}rem` }));

const BITS = [
  [-10, -13, -220, 'gold'],
  [-6.5, -19, 160, 'white'],
  [-3, -16, -300, 'gold'],
  [3, -21, 240, 'gold'],
  [6.5, -15, -180, 'white'],
  [10, -11, 280, 'gold'],
  [-8, -7, 200, 'white'],
  [8.5, -6, -260, 'white'],
].map(([x, y, turn, color]) => ({
  '--x': `${x}rem`,
  '--y': `${y}rem`,
  '--r': `${turn}deg`,
  '--c': color === 'gold' ? 'hsl(var(--stamp-gold))' : '#fff',
}));

const visible = ref(
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches && claimStamp('intro'),
);

let timer = null;

function finish() {
  clearTimeout(timer);
  window.removeEventListener('keydown', onKey);
  visible.value = false;
}

function onKey(event) {
  if (event.key === 'Escape') finish();
}

onMounted(() => {
  if (!visible.value) return;
  timer = setTimeout(finish, DURATION_MS);
  window.addEventListener('keydown', onKey);
});
onBeforeUnmount(finish);
</script>

<template>
  <button
    v-if="visible"
    type="button"
    class="intro"
    data-testid="intro-box"
    aria-label="Paket survei, lewati animasi pembuka"
    @click="finish"
  >
    <span class="box" aria-hidden="true">
      <span class="inside"><img src="/logo.png" width="159" height="159" alt="" /></span>
      <span class="flap top" />
      <span class="flap bottom" />
      <span class="flap left" />
      <span class="flap right" />
      <span class="tape">Paket survei</span>
    </span>
    <span class="puff" aria-hidden="true">
      <i v-for="(style, i) in DUST" :key="`dust-${i}`" class="dust" :style="style" />
      <i v-for="(style, i) in BITS" :key="`bit-${i}`" class="bit" :style="style" />
    </span>
  </button>
</template>

<style scoped>
.intro {
  --out: cubic-bezier(0.16, 1, 0.3, 1);
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  width: 100%;
  place-items: center;
  overflow: hidden;
  background-color: hsl(var(--primary));
  animation: intro-out 2.25s both;
}
.intro:focus-visible {
  outline: 3px solid hsl(var(--stamp-gold));
  outline-offset: -6px;
}
.intro > * {
  grid-area: 1 / 1;
}
@keyframes intro-out {
  0%,
  88% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}

.box,
.puff {
  position: relative;
  display: block;
  width: min(66vw, 17rem);
  aspect-ratio: 1;
}
.box {
  perspective: 900px;
  animation: drop 2.25s both;
}
@keyframes drop {
  0% {
    transform: translateY(-95dvh) rotate(-14deg) scale(1.35);
    animation-timing-function: cubic-bezier(0.6, 0, 1, 1);
  }
  20% {
    transform: translateY(0) rotate(0) scale(1);
    animation-timing-function: ease-out;
  }
  24% {
    transform: translateY(7%) scale(1.13, 0.86);
    animation-timing-function: ease-out;
  }
  30% {
    transform: translateY(-5%) scale(0.96, 1.05);
    animation-timing-function: ease-in-out;
  }
  36%,
  66% {
    transform: translateY(0) scale(1);
    animation-timing-function: cubic-bezier(0.7, 0, 0.9, 0.4);
  }
  90%,
  100% {
    transform: scale(9);
  }
}

.inside,
.flap {
  position: absolute;
  inset: 0;
}
.inside {
  display: grid;
  place-items: center;
  border: 4px solid #8a5f2b;
  background-color: #fff;
}
.inside img {
  width: 34%;
  height: auto;
}
.flap {
  background-color: #c8945a;
  animation: flap 0.48s cubic-bezier(0.5, 0, 0.2, 1) 1.1s both;
}
.flap.top {
  clip-path: polygon(0 0, 100% 0, 50% 50%);
  transform-origin: 50% 0;
  --to: rotateX(105deg);
}
.flap.bottom {
  clip-path: polygon(0 100%, 100% 100%, 50% 50%);
  transform-origin: 50% 100%;
  --to: rotateX(-105deg);
}
.flap.left {
  clip-path: polygon(0 0, 0 100%, 50% 50%);
  transform-origin: 0 50%;
  background-color: #b98448;
  --to: rotateY(-105deg);
}
.flap.right {
  clip-path: polygon(100% 0, 100% 100%, 50% 50%);
  transform-origin: 100% 50%;
  background-color: #b98448;
  --to: rotateY(105deg);
}
@keyframes flap {
  to {
    transform: var(--to);
  }
}

.tape {
  position: absolute;
  left: -6%;
  right: -6%;
  top: 41%;
  display: grid;
  height: 18%;
  place-items: center;
  background-color: hsl(var(--stamp-gold));
  color: hsl(var(--primary));
  font-size: 0.8125rem;
  font-weight: 900;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  box-shadow: 0 3px 0 rgb(0 0 0 / 0.18);
  animation: peel 0.4s cubic-bezier(0.7, 0, 0.3, 1) 0.8s both;
}
@keyframes peel {
  to {
    transform: translateX(150%) rotate(9deg);
    opacity: 0;
  }
}

/* Debu dan serpihan baru muncul saat kardus mendarat (fill forwards, bukan both). */
.puff i {
  position: absolute;
  left: 50%;
  top: 96%;
  opacity: 0;
}
.dust {
  width: var(--s);
  height: var(--s);
  margin: calc(var(--s) / -2);
  border-radius: 50%;
  background-color: #d9c3a0;
  animation: dust 0.75s var(--out) 0.45s forwards;
}
.bit {
  width: 0.75rem;
  height: 1rem;
  margin: -0.5rem -0.375rem;
  background-color: var(--c);
  animation: bit 0.85s cubic-bezier(0.2, 0.7, 0.4, 1) 0.45s forwards;
}
@keyframes dust {
  0% {
    opacity: 0.85;
    transform: translate(0, 0) scale(0.3);
  }
  100% {
    opacity: 0;
    transform: translate(var(--x), var(--y)) scale(1.4);
  }
}
@keyframes bit {
  0% {
    opacity: 1;
    transform: translate(0, 0) rotate(0);
  }
  55% {
    opacity: 1;
    transform: translate(var(--x), var(--y)) rotate(var(--r));
  }
  100% {
    opacity: 0;
    transform: translate(calc(var(--x) * 1.25), calc(var(--y) + 5rem)) rotate(calc(var(--r) * 1.8));
  }
}
</style>
