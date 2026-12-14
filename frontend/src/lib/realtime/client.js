import {
  REALTIME_TOPICS,
  REALTIME_UNAUTHORIZED_CODE,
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
 * Koneksi sinyal admin dengan sambung ulang otomatis. Setelah sempat putus, semua topik
 * disegarkan karena perubahan selama putus tidak dikirim ulang oleh server.
 */
export function connectRealtime({ url, onTopics, WebSocketImpl = window.WebSocket }) {
  let socket = null;
  let timer = null;
  let delay = MIN_DELAY_MS;
  let missed = false;
  let stopped = false;

  function open() {
    socket = new WebSocketImpl(url);
    socket.onopen = () => {
      delay = MIN_DELAY_MS;
      if (missed) onTopics(REALTIME_TOPICS);
      missed = false;
    };
    socket.onmessage = ({ data }) => {
      const topics = parseTopics(data);
      if (topics) onTopics(topics);
    };
    socket.onclose = ({ code }) => {
      if (stopped || code === REALTIME_UNAUTHORIZED_CODE) return;
      missed = true;
      timer = setTimeout(open, delay);
      delay = Math.min(delay * 2, MAX_DELAY_MS);
    };
  }

  open();
  return {
    close() {
      stopped = true;
      clearTimeout(timer);
      socket.close();
    },
  };
}
