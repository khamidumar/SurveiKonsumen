/**
 * Bus perubahan data di dalam proses. Topik digabung dan dikirim paling banyak sekali per
 * `delayMs`, supaya autosave dan log perilaku banyak responden tidak membanjiri admin.
 * Hanya berlaku untuk satu proses server.
 */
export function createRealtimeBus({ delayMs = 10_000 } = {}) {
  const listeners = new Set();
  const pending = new Set();
  let timer = null;

  function flush() {
    timer = null;
    const topics = [...pending];
    pending.clear();
    for (const listener of listeners) listener(topics);
  }

  return {
    publish(topic) {
      pending.add(topic);
      if (timer) return;
      timer = setTimeout(flush, delayMs);
      timer.unref?.();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const realtimeBus = createRealtimeBus();
