import { prefersReducedMotion } from '@/lib/likert.js';

/**
 * v-reveal: blok di bawah layar muncul sekali (pudar + naik 12 px) saat masuk viewport.
 * Tujuannya memandu mata ke blok yang baru terlihat, bukan menghias. Hanya opacity + transform.
 *
 * - Sudah terlihat saat dipasang, di atas layar, reduced-motion, atau tanpa IntersectionObserver:
 *   tidak disembunyikan sama sekali (tidak ada kedip, tidak ada konten yang terkunci).
 * - Satu IntersectionObserver bersama; elemen dilepas setelah tampil (sekali per elemen).
 * - Kelas `reveal` dicabut setelah transisi agar tidak ada sisa transform di elemen
 *   (menghindari efek ke dropdown, dialog, atau sticky di dalamnya).
 * - Nilai opsional: indeks jeda 60 ms untuk saudara yang muncul bersamaan.
 */
const VISIBLE_FRACTION = 0.92;
const CLEANUP_MS = 500;

let observer = null;
const pending = new Set();

function reveal(el) {
  pending.delete(el);
  observer?.unobserve(el);
  el.classList.remove('reveal-pending');
  setTimeout(() => el.classList.remove('reveal'), CLEANUP_MS);
}

function getObserver() {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) reveal(entry.target);
      // Lompat jauh (End, tautan jangkar) melewati blok di tengah tanpa memicu pengamat:
      // blok yang sudah di atas layar ikut ditampilkan agar tidak muncul tiba-tiba saat naik.
      for (const el of [...pending]) if (el.getBoundingClientRect().bottom <= 0) reveal(el);
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0 },
  );
  return observer;
}

function belowTheFold(el) {
  const rect = el.getBoundingClientRect();
  return rect.bottom > 0 && rect.top >= window.innerHeight * VISIBLE_FRACTION;
}

export const vReveal = {
  mounted(el, binding) {
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) return;
    if (!belowTheFold(el)) return;
    if (binding.value) el.style.setProperty('--i', String(binding.value));
    el.classList.add('reveal', 'reveal-pending');
    pending.add(el);
    getObserver().observe(el);
  },
  unmounted(el) {
    pending.delete(el);
    observer?.unobserve(el);
  },
};
