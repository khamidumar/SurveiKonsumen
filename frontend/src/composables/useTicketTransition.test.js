import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HOLD_MS, TEAR_MS, useTicketTransition } from './useTicketTransition.js';

const reduceMotion = (matches) => vi.stubGlobal('window', { matchMedia: () => ({ matches }) });

describe('useTicketTransition', () => {
  const { phase, play, skip } = useTicketTransition();

  beforeEach(() => {
    vi.useFakeTimers();
    reduceMotion(false);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('menahan karcis, pindah halaman, baru menyobek, lalu selesai', async () => {
    const navigate = vi.fn().mockResolvedValue();
    const done = play(navigate);
    expect(phase.value).toBe('hold');
    await vi.advanceTimersByTimeAsync(HOLD_MS - 1);
    expect(navigate).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(navigate).toHaveBeenCalledOnce();
    expect(phase.value).toBe('tear');
    await vi.advanceTimersByTimeAsync(TEAR_MS);
    await done;
    expect(phase.value).toBeNull();
  });

  it('tidak menyobek sebelum halaman tujuan siap', async () => {
    let arrive;
    const done = play(() => new Promise((resolve) => (arrive = resolve)));
    await vi.advanceTimersByTimeAsync(HOLD_MS + 5000);
    expect(phase.value).toBe('hold');
    arrive();
    await vi.advanceTimersByTimeAsync(TEAR_MS);
    await done;
    expect(phase.value).toBeNull();
  });

  it('skip langsung pindah dan menutup tanpa menunggu', async () => {
    const navigate = vi.fn().mockResolvedValue();
    const done = play(navigate);
    skip();
    await done;
    expect(navigate).toHaveBeenCalledOnce();
    expect(phase.value).toBeNull();
  });

  it('prefers-reduced-motion: langsung pindah tanpa karcis', async () => {
    reduceMotion(true);
    const navigate = vi.fn().mockResolvedValue();
    const done = play(navigate);
    expect(phase.value).toBeNull();
    await done;
    expect(navigate).toHaveBeenCalledOnce();
  });

  it('pindah halaman gagal: karcis ditutup dan error diteruskan', async () => {
    const done = play(() => Promise.reject(new Error('chunk gagal dimuat')));
    const caught = expect(done).rejects.toThrow('chunk gagal dimuat');
    await vi.advanceTimersByTimeAsync(HOLD_MS);
    await caught;
    expect(phase.value).toBeNull();
  });
});
