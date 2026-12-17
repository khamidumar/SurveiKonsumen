import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getCart, setCartQty } from './shop.js';
import { saveSurveyAnswer } from './survey.js';

/** fetch yang tidak pernah dibalas, tetapi tunduk pada AbortSignal seperti fetch asli. */
function hangingFetch(_url, init) {
  return new Promise((_resolve, reject) => {
    init.signal?.addEventListener('abort', () =>
      reject(new DOMException('The operation was aborted.', 'AbortError')),
    );
  });
}

describe('request yang menggantung berakhir sebagai NETWORK_ERROR', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn(hangingFetch));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each([
    ['autosave jawaban', () => saveSurveyAnswer('q1', { value: 3 })],
    ['ubah keranjang', () => setCartQty('p1', 2)],
    ['muat keranjang', () => getCart()],
  ])('%s', async (_name, call) => {
    let outcome = 'masih menunggu';
    call().then(
      () => {
        outcome = 'sukses';
      },
      (error) => {
        outcome = error.code ?? error.name;
      },
    );
    await vi.advanceTimersByTimeAsync(16_000);
    expect(outcome).toBe('NETWORK_ERROR');
  });
});
