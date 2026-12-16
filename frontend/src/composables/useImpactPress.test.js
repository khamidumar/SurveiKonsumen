import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useImpactPress } from './useImpactPress.js';

function setReducedMotion(reduce) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduce });
}

function setup() {
  document.body.innerHTML = '<div><button></button><div class="layer"></div></div>';
  const button = document.querySelector('button');
  const layer = document.querySelector('.layer');
  Object.defineProperty(button, 'offsetWidth', { value: 200, configurable: true });
  Object.defineProperty(button, 'offsetHeight', { value: 52, configurable: true });
  button.getBoundingClientRect = () => ({ left: 10, top: 20 });
  const press = useImpactPress(
    () => button,
    () => layer,
  );
  return { button, layer, press };
}

describe('useImpactPress', () => {
  beforeEach(() => {
    // jsdom tidak punya Web Animations; cukup objek dengan onfinish.
    Element.prototype.animate = vi.fn(() => ({}));
  });
  afterEach(() => {
    delete Element.prototype.animate;
    vi.restoreAllMocks();
  });

  it('squash saat ditekan, lalu splash keluar dari titik tekan', () => {
    setReducedMotion(false);
    const { button, layer, press } = setup();

    press.onPointerdown({ clientX: 60, clientY: 40 });
    expect(button.classList.contains('is-pressed')).toBe(true);

    press.impact();
    expect(button.classList.contains('is-pressed')).toBe(false);
    expect(button.querySelectorAll('.auth-flash')).toHaveLength(1);
    // 1 cincin + 10 percikan, berpusat di titik tekan (50, 20) relatif tombol.
    expect(layer.children).toHaveLength(11);
    const ring = layer.querySelector('.auth-ring');
    expect(ring.style.left).toBe('42px');
    expect(ring.style.top).toBe('12px');
  });

  it('tanpa titik tekan (Enter) splash dimulai dari tengah tombol', () => {
    setReducedMotion(false);
    const { layer, press } = setup();
    press.impact();
    const ring = layer.querySelector('.auth-ring');
    expect(ring.style.left).toBe('92px');
    expect(ring.style.top).toBe('18px');
  });

  it('reduced-motion: tidak ada squash maupun splash', () => {
    setReducedMotion(true);
    const { button, layer, press } = setup();
    press.onPointerdown({ clientX: 60, clientY: 40 });
    expect(button.classList.contains('is-pressed')).toBe(false);
    press.impact();
    expect(layer.children).toHaveLength(0);
    expect(button.children).toHaveLength(0);
    expect(Element.prototype.animate).not.toHaveBeenCalled();
  });

  it('elemen splash dibuang setelah animasinya selesai', () => {
    setReducedMotion(false);
    const handles = [];
    Element.prototype.animate = vi.fn(() => {
      const handle = {};
      handles.push(handle);
      return handle;
    });
    const { layer, press } = setup();
    press.impact();
    for (const handle of handles) handle.onfinish?.();
    expect(layer.children).toHaveLength(0);
  });
});
