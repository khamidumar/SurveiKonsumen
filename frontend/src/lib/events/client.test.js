import { describe, expect, it, vi } from 'vitest';

import { BehaviorLogClient } from './client.js';
import { BehaviorEventQueue, buildClientEvent, chunkEvents, MAX_QUEUE_SIZE } from './queue.js';

/** Jam dan timer manual: tes tidak bergantung pada waktu nyata. */
function harness({ postOk = true } = {}) {
  let now = Date.UTC(2026, 11, 7, 10, 0, 0);
  const timers = new Map();
  let nextId = 1;
  const posts = [];
  const beacons = [];
  const transport = {
    post: vi.fn(async (url, body) => {
      posts.push(JSON.parse(body).events);
      return typeof postOk === 'function' ? postOk(posts.length) : postOk;
    }),
    beacon: vi.fn((url, body) => {
      beacons.push(JSON.parse(body).events);
      return true;
    }),
  };
  const scheduler = {
    set: (cb, ms) => {
      const id = nextId++;
      timers.set(id, { cb, at: now + ms });
      return id;
    },
    clear: (id) => timers.delete(id),
  };
  const client = new BehaviorLogClient({ now: () => now, transport, scheduler });
  async function advance(ms) {
    now += ms;
    for (const [id, t] of [...timers]) {
      if (t.at <= now) {
        timers.delete(id);
        t.cb();
      }
    }
    // Tunggu kiriman yang dipicu timer selesai (transport tiruan resolve di microtask).
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return { client, posts, beacons, advance, timers, transport };
}

describe('BehaviorEventQueue', () => {
  it('flush berdasarkan ukuran/waktu; drain mereset; antrean dibatasi', () => {
    let now = 0;
    const queue = new BehaviorEventQueue(() => now, 5000, 3);
    queue.enqueue(buildClientEvent('CATEGORY_FILTER', {}, () => now));
    expect(queue.shouldFlushByTime()).toBe(false);
    now = 5000;
    expect(queue.shouldFlushByTime()).toBe(true);
    queue.enqueue({});
    queue.enqueue({});
    expect(queue.shouldFlushBySize()).toBe(true);
    expect(queue.drain()).toHaveLength(3);
    expect(queue.shouldFlushByTime()).toBe(false);
    for (let i = 0; i < MAX_QUEUE_SIZE + 5; i += 1) queue.enqueue({ i });
    expect(queue.size).toBe(MAX_QUEUE_SIZE);
  });

  it('buildClientEvent hanya menyertakan field yang ada; chunk maksimal 50', () => {
    expect(
      buildClientEvent('PRODUCT_VIEW_CLOSE', { productId: 'p', durationMs: 0 }, () => 0),
    ).toEqual({
      type: 'PRODUCT_VIEW_CLOSE',
      clientTs: '1970-01-01T00:00:00.000Z',
      productId: 'p',
      durationMs: 0,
    });
    expect(chunkEvents(Array.from({ length: 120 }), 50).map((c) => c.length)).toEqual([50, 50, 20]);
  });
});

describe('BehaviorLogClient', () => {
  it('flush saat 20 event tercapai', async () => {
    const h = harness();
    for (let i = 0; i < 20; i += 1) h.client.track('CATEGORY_FILTER');
    await h.client.flushNow();
    expect(h.posts).toHaveLength(1);
    expect(h.posts[0]).toHaveLength(20);
  });

  it('flush saat interval 5 detik tercapai', async () => {
    const h = harness();
    h.client.track('CHECKOUT_CONFIRM_OPEN');
    await h.advance(4999);
    expect(h.posts).toHaveLength(0);
    await h.advance(1);
    expect(h.posts).toEqual([[expect.objectContaining({ type: 'CHECKOUT_CONFIRM_OPEN' })]]);
  });

  it('halaman disembunyikan: finalizer dulu, lalu sendBeacon', () => {
    const h = harness();
    h.client.track('PRODUCT_VIEW_OPEN', { productId: 'p1' });
    h.client.addFinalizer(() =>
      h.client.track('PRODUCT_VIEW_CLOSE', { productId: 'p1', durationMs: 900 }),
    );
    h.client.flushOnHide();
    expect(h.transport.post).not.toHaveBeenCalled();
    expect(h.beacons[0].map((e) => e.type)).toEqual(['PRODUCT_VIEW_OPEN', 'PRODUCT_VIEW_CLOSE']);
    expect(h.client.pendingCount).toBe(0);
  });

  it('membagi kiriman menjadi batch maksimal 50', async () => {
    const h = harness();
    const client = new BehaviorLogClient({
      now: () => 0,
      transport: h.transport,
      scheduler: { set: () => 1, clear: () => {} },
      threshold: 1000,
    });
    for (let i = 0; i < 120; i += 1) client.track('CATEGORY_FILTER');
    await client.flushNow();
    expect(h.posts.map((b) => b.length)).toEqual([50, 50, 20]);
  });

  it('retry maksimal 3× lalu event dibuang; tidak pernah melempar', async () => {
    const h = harness({ postOk: false });
    h.client.track('CATEGORY_FILTER');
    await h.client.flushNow();
    await h.advance(1000);
    await h.advance(2500);
    await h.advance(5000);
    expect(h.posts).toHaveLength(4);
    await h.advance(60_000);
    expect(h.posts).toHaveLength(4);
    expect(h.client.pendingCount).toBe(0);

    const throwing = new BehaviorLogClient({
      transport: { post: () => Promise.reject(new Error('x')), beacon: () => {} },
      scheduler: { set: () => 1, clear: () => {} },
    });
    throwing.track('CATEGORY_FILTER');
    await expect(throwing.flushNow()).resolves.toBeUndefined();
  });

  it('kiriman yang gagal lalu berhasil mempertahankan urutan event', async () => {
    const h = harness({ postOk: (n) => n > 1 });
    h.client.track('CHECKOUT_CONFIRM_OPEN');
    await h.client.flushNow();
    h.client.track('CHECKOUT_CONFIRM_CANCEL');
    await h.advance(1000);
    expect(h.posts[1].map((e) => e.type)).toEqual([
      'CHECKOUT_CONFIRM_OPEN',
      'CHECKOUT_CONFIRM_CANCEL',
    ]);
  });

  it('tidak mengirim saat dinonaktifkan', async () => {
    const h = harness();
    h.client.setEnabled(false);
    h.client.track('CATEGORY_FILTER');
    await h.client.flushNow();
    h.client.flushOnHide();
    expect(h.posts).toHaveLength(0);
    expect(h.beacons).toHaveLength(0);
  });
});
