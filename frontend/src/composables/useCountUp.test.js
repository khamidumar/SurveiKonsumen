import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';

vi.mock('@/lib/likert.js', () => ({ prefersReducedMotion: () => false }));

const { useCountUp } = await import('./useCountUp.js');

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useCountUp', () => {
  it('tetap berakhir di nilai sumber walau requestAnimationFrame berhenti (tab di latar)', async () => {
    vi.useFakeTimers();
    // rAF yang tidak pernah memanggil callback = browser menahan frame.
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => {});
    const source = ref(500_000);
    const display = useCountUp(source, { duration: 300 });
    source.value = 380_000;
    await nextTick();
    expect(display.value).toBe(500_000);
    vi.advanceTimersByTime(400);
    expect(display.value).toBe(380_000);
  });
});
