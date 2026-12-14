import { createApp } from './app.js';
import { getEnv } from './config/env.js';
import { createAdminStream } from './realtime/admin-stream.js';

const env = getEnv();
const adminStream = createAdminStream();
const app = createApp({ adminStream });

const server = app.listen(env.PORT, (error) => {
  if (error) {
    console.error(`[server] gagal listen di port ${env.PORT}: ${error.code ?? error.message}`);
    process.exit(1);
  }
  console.log(`[server] listening on http://localhost:${env.PORT}`);
});

function shutdown() {
  adminStream.close();
  server.close(() => process.exit(0));
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
