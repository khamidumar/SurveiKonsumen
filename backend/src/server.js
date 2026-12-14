import { createApp } from './app.js';
import { getEnv } from './config/env.js';
import { attachAdminSocket } from './realtime/admin-socket.js';

const env = getEnv();
const app = createApp();

const server = app.listen(env.PORT, (error) => {
  if (error) {
    console.error(`[server] gagal listen di port ${env.PORT}: ${error.code ?? error.message}`);
    process.exit(1);
  }
  console.log(`[server] listening on http://localhost:${env.PORT}`);
});

const adminSocket = attachAdminSocket(server);

function shutdown() {
  adminSocket.close();
  server.close(() => process.exit(0));
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
