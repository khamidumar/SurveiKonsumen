import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { REALTIME_TOPICS } from '@survei/shared/validators/realtime.js';

import { connectRealtime } from './client.js';

class FakeSource {
  static all = [];
  constructor(url) {
    this.url = url;
    this.closed = false;
    this.listeners = {};
    FakeSource.all.push(this);
  }
  addEventListener(name, listener) {
    this.listeners[name] = listener;
  }
  close() {
    this.closed = true;
  }
}
const last = () => FakeSource.all.at(-1);
const drop = () => last().onerror();
const say = (data) => last().onmessage({ data });

let onTopics;
let client;

beforeEach(() => {
  vi.useFakeTimers();
  FakeSource.all = [];
  onTopics = vi.fn();
  client = connectRealtime({ url: '/api/admin/stream', onTopics, EventSourceImpl: FakeSource });
});
afterEach(() => {
  client.close();
  vi.useRealTimers();
});

describe('klien realtime admin', () => {
  it('meneruskan topik dari pesan yang sah', () => {
    last().onopen();
    say(JSON.stringify({ type: 'changed', topics: ['products'] }));
    expect(onTopics).toHaveBeenCalledExactlyOnceWith(['products']);
  });

  it.each([
    'bukan json',
    JSON.stringify({ type: 'changed', topics: ['rahasia'] }),
    JSON.stringify({ type: 'changed', topics: ['products'], extra: 1 }),
  ])('mengabaikan pesan tidak sah: %s', (data) => {
    say(data);
    expect(onTopics).not.toHaveBeenCalled();
  });

  it('menutup sumber yang galat lalu menyambung ulang dengan jeda berlipat, paling lama 30 detik', () => {
    for (const delay of [1000, 2000, 4000, 8000, 16000, 30000, 30000]) {
      const source = last();
      const count = FakeSource.all.length;
      drop();
      expect(source.closed).toBe(true);
      vi.advanceTimersByTime(delay - 1);
      expect(FakeSource.all).toHaveLength(count);
      vi.advanceTimersByTime(1);
      expect(FakeSource.all).toHaveLength(count + 1);
    }
  });

  it('setelah tersambung lagi, semua topik disegarkan dan jeda kembali 1 detik', () => {
    last().onopen();
    expect(onTopics).not.toHaveBeenCalled();
    drop();
    vi.advanceTimersByTime(1000);
    last().onopen();
    expect(onTopics).toHaveBeenCalledExactlyOnceWith(REALTIME_TOPICS);
    drop();
    vi.advanceTimersByTime(1000);
    expect(FakeSource.all).toHaveLength(3);
  });

  it('tidak menyambung ulang bila server menyatakan sesi tidak sah', () => {
    last().listeners.unauthorized();
    expect(last().closed).toBe(true);
    vi.advanceTimersByTime(60_000);
    expect(FakeSource.all).toHaveLength(1);
  });

  it('close() menutup sumber dan menghentikan sambung ulang', () => {
    drop();
    client.close();
    vi.advanceTimersByTime(60_000);
    expect(FakeSource.all).toHaveLength(1);
  });
});
