export const FLUSH_INTERVAL_MS = 5_000;
export const FLUSH_THRESHOLD = 20;
export const MAX_BATCH_SIZE = 50;
export const MAX_QUEUE_SIZE = 200;

/** Event klien siap kirim; field opsional hanya disertakan bila ada. */
export function buildClientEvent(type, payload = {}, now = Date.now) {
  return {
    type,
    clientTs: new Date(now()).toISOString(),
    ...(payload.productId ? { productId: payload.productId } : {}),
    ...(payload.qty !== undefined ? { qty: payload.qty } : {}),
    ...(payload.durationMs !== undefined ? { durationMs: payload.durationMs } : {}),
    ...(payload.meta ? { meta: payload.meta } : {}),
  };
}

export function chunkEvents(events, size = MAX_BATCH_SIZE) {
  const chunks = [];
  for (let i = 0; i < events.length; i += size) chunks.push(events.slice(i, i + size));
  return chunks;
}

/** Antrean murni (tanpa timer/browser) agar bisa diuji deterministik. */
export class BehaviorEventQueue {
  #items = [];
  #lastFlushAt;

  constructor(now = Date.now, intervalMs = FLUSH_INTERVAL_MS, threshold = FLUSH_THRESHOLD) {
    this.now = now;
    this.intervalMs = intervalMs;
    this.threshold = threshold;
    this.#lastFlushAt = now();
  }

  get size() {
    return this.#items.length;
  }

  /** Antrean penuh: event tertua dibuang agar memori tetap terbatas. */
  enqueue(event) {
    if (this.#items.length >= MAX_QUEUE_SIZE) this.#items.shift();
    this.#items.push(event);
  }

  shouldFlushBySize() {
    return this.#items.length >= this.threshold;
  }

  shouldFlushByTime() {
    return this.#items.length > 0 && this.now() - this.#lastFlushAt >= this.intervalMs;
  }

  drain() {
    const drained = this.#items;
    this.#items = [];
    this.#lastFlushAt = this.now();
    return drained;
  }

  requeueFront(events) {
    if (events.length === 0) return;
    const merged = [...events, ...this.#items];
    this.#items = merged.slice(Math.max(0, merged.length - MAX_QUEUE_SIZE));
  }

  clear() {
    this.#items = [];
    this.#lastFlushAt = this.now();
  }
}
