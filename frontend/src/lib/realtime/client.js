import {
  REALTIME_TOPICS,
  REALTIME_UNAUTHORIZED_EVENT,
  realtimeMessageSchema,
} from '@survei/shared/validators/realtime.js';

const MIN_DELAY_MS = 1000;
const MAX_DELAY_MS = 30_000;

function parseTopics(data) {
  try {
    const result = realtimeMessageSchema.safeParse(JSON.parse(data));
    return result.success ? result.data.topics : null;
  } catch {
    return null;
  }
}

/**
 * Aliran sinyal admin (SSE) dengan sambung ulang sendiri: `EventSource` menyerah permanen bila
 * server sempat menjawab 502 saat restart. Setelah sempat putus, semua topik disegarkan karena
 * perubahan selama putus tidak dikirim ulang oleh server.
 */
export function connectRealtime({ url, onTopics, EventSourceImpl = window.EventSource }) {
  let source = null;
  let timer = null;
  let delay = MIN_DELAY_MS;
  let missed = false;
  let stopped = false;

  function close() {
    stopped = true;
    clearTimeout(timer);
    source.close();
  }

  function open() {
    source = new EventSourceImpl(url);
    source.onopen = () => {
      delay = MIN_DELAY_MS;
      if (missed) onTopics(REALTIME_TOPICS);
      missed = false;
    };
    source.onmessage = ({ data }) => {
      const topics = parseTopics(data);
      if (topics) onTopics(topics);
    };
    source.addEventListener(REALTIME_UNAUTHORIZED_EVENT, close);
    source.onerror = () => {
      if (stopped) return;
      source.close();
      missed = true;
      timer = setTimeout(open, delay);
      delay = Math.min(delay * 2, MAX_DELAY_MS);
    };
  }

  open();
  return { close };
}
