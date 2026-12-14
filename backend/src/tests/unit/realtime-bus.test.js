import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createRealtimeBus } from '../../lib/realtime-bus.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('realtime bus', () => {
  it('menggabungkan banyak perubahan menjadi satu kiriman per jeda', () => {
    const bus = createRealtimeBus({ delayMs: 2000 });
    const sent = [];
    bus.subscribe((topics) => sent.push(topics));

    bus.publish('respondents');
    bus.publish('respondents');
    bus.publish('products');
    vi.advanceTimersByTime(1999);
    expect(sent).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(sent).toEqual([['respondents', 'products']]);
  });

  it('perubahan sesudah kiriman dijadwalkan lagi', () => {
    const bus = createRealtimeBus({ delayMs: 2000 });
    const sent = [];
    bus.subscribe((topics) => sent.push(topics));

    bus.publish('questions');
    vi.advanceTimersByTime(2000);
    bus.publish('settings');
    vi.advanceTimersByTime(2000);
    expect(sent).toEqual([['questions'], ['settings']]);
  });

  it('bawaan: paling banyak satu kiriman tiap 10 detik', () => {
    const bus = createRealtimeBus();
    const listener = vi.fn();
    bus.subscribe(listener);
    bus.publish('respondents');
    vi.advanceTimersByTime(9999);
    expect(listener).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(listener).toHaveBeenCalledExactlyOnceWith(['respondents']);
  });

  it('berhenti mengirim setelah unsubscribe', () => {
    const bus = createRealtimeBus({ delayMs: 10 });
    const listener = vi.fn();
    const unsubscribe = bus.subscribe(listener);
    unsubscribe();
    bus.publish('admins');
    vi.advanceTimersByTime(10);
    expect(listener).not.toHaveBeenCalled();
  });
});
