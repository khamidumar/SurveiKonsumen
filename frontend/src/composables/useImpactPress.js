import { prefersReducedMotion } from '@/lib/likert.js';

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const DROPS = 10;

/**
 * Umpan balik tekan tombol utama login: squash saat ditekan, stretch lalu kembali saat dilepas,
 * dan splash (kilat, cincin, percikan) dari titik tekan. Memberi tahu bahwa tekanan diterima
 * sebelum server menjawab. Hanya transform/opacity lewat Web Animations, elemen splash dibuang
 * setelah selesai. Reduced-motion: tidak ada gerak sama sekali.
 *
 * @param {() => HTMLElement | null} getButton
 * @param {() => HTMLElement | null} getSplashLayer lapisan di luar tombol agar percikan bisa keluar
 */
export function useImpactPress(getButton, getSplashLayer) {
  let hit = null;

  function onPointerdown(event) {
    const button = getButton();
    if (!button) return;
    const rect = button.getBoundingClientRect();
    hit = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    if (!prefersReducedMotion()) button.classList.add('is-pressed');
  }

  function onPointerleave() {
    getButton()?.classList.remove('is-pressed');
  }

  function spawn(parent, className, size, x, y) {
    const el = document.createElement(className === 'auth-flash' ? 'span' : 'i');
    if (className) el.className = className;
    if (size) Object.assign(el.style, { width: `${size}px`, height: `${size}px` });
    el.style.left = `${x - (size ? size / 2 : 0)}px`;
    el.style.top = `${y - (size ? size / 2 : 0)}px`;
    parent.appendChild(el);
    return el;
  }

  function animateOnce(el, keyframes, options) {
    el.animate(keyframes, options).onfinish = () => el.remove();
  }

  /** Dipanggil saat form dikirim (klik atau Enter). Tanpa titik tekan: dari tengah tombol. */
  function impact() {
    const button = getButton();
    const layer = getSplashLayer();
    const point = hit;
    hit = null;
    if (!button) return;
    button.classList.remove('is-pressed');
    if (prefersReducedMotion() || typeof button.animate !== 'function') return;

    const { x, y } = point ?? { x: button.offsetWidth / 2, y: button.offsetHeight / 2 };
    button.animate(
      [
        { transform: 'scale(1.05, 0.88)' },
        { transform: 'scale(0.95, 1.08)', offset: 0.35 },
        { transform: 'scale(1.02, 0.98)', offset: 0.65 },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 420, easing: EASE },
    );
    animateOnce(
      spawn(button, 'auth-flash', 0, x, y),
      [
        { transform: 'scale(0)', opacity: 1 },
        { transform: 'scale(60)', opacity: 0 },
      ],
      { duration: 520, easing: EASE },
    );
    if (!layer) return;
    animateOnce(
      spawn(layer, 'auth-ring', 16, x, y),
      [
        { transform: 'scale(0.4)', opacity: 0.9 },
        { transform: 'scale(5)', opacity: 0 },
      ],
      { duration: 480, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' },
    );
    for (let n = 0; n < DROPS; n += 1) {
      const angle = (n / DROPS) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const distance = 30 + Math.random() * 22;
      animateOnce(
        spawn(layer, '', 4 + Math.random() * 4, x, y),
        [
          { transform: 'translate(0, 0) scale(1)', opacity: 1 },
          {
            transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px) scale(0.2)`,
            opacity: 0,
          },
        ],
        { duration: 520 + Math.random() * 120, easing: 'cubic-bezier(0.15, 0.75, 0.3, 1)' },
      );
    }
  }

  return { onPointerdown, onPointerleave, impact };
}
