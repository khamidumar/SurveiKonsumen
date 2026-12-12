import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let reduced = false;
vi.mock('@/lib/likert.js', () => ({ prefersReducedMotion: () => reduced }));

const { vReveal } = await import('./reveal.js');

let callback;
const observe = vi.fn();
const unobserve = vi.fn();

class FakeObserver {
  constructor(cb) {
    callback = cb;
  }
  observe = observe;
  unobserve = unobserve;
}

function makeEl(top, bottom = top + 100) {
  const el = document.createElement('div');
  el.getBoundingClientRect = () => ({ top, bottom });
  return el;
}

beforeEach(() => {
  reduced = false;
  vi.stubGlobal('IntersectionObserver', FakeObserver);
  vi.stubGlobal('innerHeight', 800);
  observe.mockClear();
  unobserve.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('v-reveal', () => {
  it('tidak menyembunyikan elemen yang sudah terlihat', () => {
    const el = makeEl(100);
    vReveal.mounted(el, { value: undefined });
    expect(el.classList.contains('reveal-pending')).toBe(false);
    expect(observe).not.toHaveBeenCalled();
  });

  it('tidak menyembunyikan elemen yang sudah lewat di atas layar', () => {
    const el = makeEl(-500, -100);
    vReveal.mounted(el, { value: undefined });
    expect(el.classList.contains('reveal-pending')).toBe(false);
  });

  it('menyembunyikan elemen di bawah layar lalu menampilkannya sekali saat terlihat', () => {
    vi.useFakeTimers();
    const el = makeEl(1500);
    vReveal.mounted(el, { value: 2 });
    expect(el.classList.contains('reveal-pending')).toBe(true);
    expect(el.style.getPropertyValue('--i')).toBe('2');
    expect(observe).toHaveBeenCalledWith(el);

    callback([{ target: el, isIntersecting: false }]);
    expect(el.classList.contains('reveal-pending')).toBe(true);

    callback([{ target: el, isIntersecting: true }]);
    expect(el.classList.contains('reveal-pending')).toBe(false);
    expect(unobserve).toHaveBeenCalledWith(el);
    expect(el.classList.contains('reveal')).toBe(true);
    vi.advanceTimersByTime(600);
    expect(el.classList.contains('reveal')).toBe(false);
  });

  it('ikut menampilkan blok yang terlewati saat lompat jauh', () => {
    const skipped = makeEl(1500);
    const target = makeEl(2500);
    vReveal.mounted(skipped, { value: undefined });
    vReveal.mounted(target, { value: undefined });
    skipped.getBoundingClientRect = () => ({ top: -900, bottom: -800 });
    callback([{ target, isIntersecting: true }]);
    expect(skipped.classList.contains('reveal-pending')).toBe(false);
    expect(target.classList.contains('reveal-pending')).toBe(false);
  });

  it('tidak berbuat apa-apa saat reduced-motion', () => {
    reduced = true;
    const el = makeEl(1500);
    vReveal.mounted(el, { value: undefined });
    expect(el.classList.contains('reveal-pending')).toBe(false);
    expect(observe).not.toHaveBeenCalled();
  });

  it('tidak berbuat apa-apa tanpa IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const el = makeEl(1500);
    vReveal.mounted(el, { value: undefined });
    expect(el.classList.contains('reveal-pending')).toBe(false);
  });

  it('melepas pengamatan saat dilepas dari DOM', () => {
    const el = makeEl(1500);
    vReveal.mounted(el, { value: undefined });
    vReveal.unmounted(el);
    expect(unobserve).toHaveBeenCalledWith(el);
  });
});
