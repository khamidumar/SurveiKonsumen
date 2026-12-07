import {
  BehaviorEventQueue,
  buildClientEvent,
  chunkEvents,
  FLUSH_INTERVAL_MS,
  FLUSH_THRESHOLD,
  MAX_BATCH_SIZE,
} from './queue.js';

export const EVENTS_ENDPOINT = '/api/events';
const RETRY_DELAYS_MS = [1_000, 2_500, 5_000];

function defaultTransport() {
  return {
    async post(url, body) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          keepalive: true,
          body,
        });
        return res.ok;
      } catch {
        return false;
      }
    },
    beacon(url, body) {
      try {
        if (typeof navigator?.sendBeacon !== 'function') return false;
        return navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }));
      } catch {
        return false;
      }
    },
  };
}

const defaultScheduler = {
  set: (callback, ms) => setTimeout(callback, ms),
  clear: (handle) => clearTimeout(handle),
};

/**
 * Pencatat event UI: batch 20 event atau tiap 5 detik, `sendBeacon` saat halaman
 * disembunyikan, retry maksimal 3×. Tidak pernah melempar error ke UI.
 */
export class BehaviorLogClient {
  #queue;
  #transport;
  #scheduler;
  #url;
  #maxRetries;
  #onError;
  #now;
  #finalizers = new Set();
  #timer = null;
  #retryAttempt = 0;
  #inFlight = null;
  #enabled = true;

  constructor(options = {}) {
    this.#now = options.now ?? Date.now;
    this.#queue = new BehaviorEventQueue(
      this.#now,
      options.intervalMs ?? FLUSH_INTERVAL_MS,
      options.threshold ?? FLUSH_THRESHOLD,
    );
    this.#transport = options.transport ?? defaultTransport();
    this.#scheduler = options.scheduler ?? defaultScheduler;
    this.#url = options.url ?? EVENTS_ENDPOINT;
    this.#maxRetries = options.maxRetries ?? 3;
    this.#onError = options.onError ?? (() => {});
  }

  get pendingCount() {
    return this.#queue.size;
  }

  setEnabled(enabled) {
    this.#enabled = enabled;
    if (!enabled) {
      this.#queue.clear();
      this.#clearTimer();
    }
  }

  /** Finalizer dijalankan sebelum flush saat halaman disembunyikan (mis. PRODUCT_VIEW_CLOSE). */
  addFinalizer(finalizer) {
    this.#finalizers.add(finalizer);
    return () => this.#finalizers.delete(finalizer);
  }

  track(type, payload = {}) {
    if (!this.#enabled) return;
    try {
      this.#queue.enqueue(buildClientEvent(type, payload, this.#now));
      if (this.#queue.shouldFlushBySize()) this.flushNow();
      else this.#ensureTimer();
    } catch (error) {
      this.#report(error);
    }
  }

  flushNow({ beacon = false } = {}) {
    if (this.#inFlight) return this.#inFlight;
    this.#inFlight = this.#doFlush(beacon).finally(() => {
      this.#inFlight = null;
    });
    return this.#inFlight;
  }

  flushOnHide() {
    for (const finalizer of this.#finalizers) {
      try {
        finalizer();
      } catch (error) {
        this.#report(error);
      }
    }
    // Beacon dikirim langsung (bukan menunggu flush yang sedang berjalan).
    this.#sendBeacon(this.#queue.drain());
  }

  attach() {
    if (typeof window === 'undefined') return () => {};
    const onPageHide = () => this.flushOnHide();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') this.flushOnHide();
    };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }

  dispose() {
    this.#clearTimer();
    this.#finalizers.clear();
    this.#queue.clear();
  }

  #sendBeacon(events) {
    if (!this.#enabled) return;
    for (const batch of chunkEvents(events, MAX_BATCH_SIZE)) {
      try {
        this.#transport.beacon(this.#url, JSON.stringify({ events: batch }));
      } catch (error) {
        this.#report(error);
      }
    }
  }

  async #doFlush(beacon) {
    this.#clearTimer();
    if (!this.#enabled) return;
    const events = this.#queue.drain();
    if (events.length === 0) return;
    if (beacon) {
      this.#sendBeacon(events);
      return;
    }

    const failed = [];
    for (const batch of chunkEvents(events, MAX_BATCH_SIZE)) {
      try {
        const ok = await this.#transport.post(this.#url, JSON.stringify({ events: batch }));
        if (!ok) failed.push(...batch);
      } catch (error) {
        this.#report(error);
        failed.push(...batch);
      }
    }

    if (failed.length === 0 || this.#retryAttempt >= this.#maxRetries) {
      // Sukses, atau batas retry habis: event gagal dibuang agar UI tidak terbebani.
      this.#retryAttempt = 0;
      this.#ensureTimer();
      return;
    }
    this.#queue.requeueFront(failed);
    const delay = RETRY_DELAYS_MS[Math.min(this.#retryAttempt, RETRY_DELAYS_MS.length - 1)];
    this.#retryAttempt += 1;
    this.#schedule(delay);
  }

  #ensureTimer() {
    if (this.#timer !== null || this.#queue.size === 0) return;
    this.#schedule(FLUSH_INTERVAL_MS);
  }

  #schedule(delay) {
    this.#clearTimer();
    this.#timer = this.#scheduler.set(() => {
      this.#timer = null;
      this.flushNow();
    }, delay);
  }

  #clearTimer() {
    if (this.#timer === null) return;
    this.#scheduler.clear(this.#timer);
    this.#timer = null;
  }

  #report(error) {
    try {
      this.#onError(error);
    } catch {
      // jangan pernah mengganggu UI
    }
  }
}

let singleton = null;

export function getBehaviorLog() {
  singleton ??= new BehaviorLogClient();
  return singleton;
}
