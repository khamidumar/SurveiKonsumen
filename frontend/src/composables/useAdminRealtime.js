import { useQueryClient } from '@tanstack/vue-query';
import { onScopeDispose, watch } from 'vue';

import { REALTIME_PATH } from '@survei/shared/validators/realtime.js';

import { connectRealtime } from '@/lib/realtime/client.js';
import { createRefresher } from '@/lib/realtime/refresher.js';

/** Auto-refresh data admin selama `enabled` (getter) bernilai true. */
export function useAdminRealtime(enabled) {
  const queryClient = useQueryClient();
  let stop = null;

  function disconnect() {
    stop?.();
    stop = null;
  }

  function connect() {
    const refresher = createRefresher(queryClient);
    const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const client = connectRealtime({
      url: `${scheme}://${window.location.host}${REALTIME_PATH}`,
      onTopics: refresher.push,
    });
    stop = () => {
      client.close();
      refresher.dispose();
    };
  }

  watch(enabled, (on) => (on ? connect() : disconnect()), { immediate: true });
  onScopeDispose(disconnect);
}
