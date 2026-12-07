import { onBeforeUnmount, onMounted } from 'vue';

import { getBehaviorLog } from '@/lib/events/client.js';

/**
 * Pencatat event UI untuk halaman responden aktif (SURVEYING/SHOPPING).
 * Kegagalan kirim ditelan diam-diam; UI tidak pernah menunggu pengiriman event.
 */
export function useBehaviorLog() {
  const client = getBehaviorLog();
  let detach = () => {};

  onMounted(() => {
    client.setEnabled(true);
    detach = client.attach();
  });
  onBeforeUnmount(() => {
    client.flushNow();
    detach();
  });

  return {
    track: (type, payload) => client.track(type, payload),
    addFinalizer: (finalizer) => client.addFinalizer(finalizer),
    flush: () => client.flushNow(),
  };
}
