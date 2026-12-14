import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { REALTIME_TOPICS } from '@survei/shared/validators/realtime.js';

import { connectRealtime } from './client.js';

class FakeSocket {
  static all = [];
  constructor(url) {
    this.url = url;
    this.closedByClient = false;
    FakeSocket.all.push(this);
  }
  close() {
    this.closedByClient = true;
    this.onclose?.({ code: 1000 });
  }
}
const last = () => FakeSocket.all.at(-1);
const drop = (code = 1006) => last().onclose({ code });
const say = (data) => last().onmessage({ data });

let onTopics;
let client;

beforeEach(() => {
  vi.useFakeTimers();
  FakeSocket.all = [];
  onTopics = vi.fn();
  client = connectRealtime({ url: 'ws://x/api/admin/ws', onTopics, WebSocketImpl: FakeSocket });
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

  it('menyambung ulang dengan jeda berlipat, paling lama 30 detik', () => {
    for (const delay of [1000, 2000, 4000, 8000, 16000, 30000, 30000]) {
      const count = FakeSocket.all.length;
      drop();
      vi.advanceTimersByTime(delay - 1);
      expect(FakeSocket.all).toHaveLength(count);
      vi.advanceTimersByTime(1);
      expect(FakeSocket.all).toHaveLength(count + 1);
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
    expect(FakeSocket.all).toHaveLength(3);
  });

  it('tidak menyambung ulang bila sesi ditolak (4401)', () => {
    drop(4401);
    vi.advanceTimersByTime(60_000);
    expect(FakeSocket.all).toHaveLength(1);
  });

  it('close() menutup socket dan menghentikan sambung ulang', () => {
    drop();
    client.close();
    vi.advanceTimersByTime(60_000);
    expect(FakeSocket.all).toHaveLength(1);
  });
});
