import { requireDatabaseUrl } from './lib/cli-env.js';
import { databaseName } from './lib/guard.js';
import { resetDatabase } from './lib/reset-db.js';

const url = requireDatabaseUrl();
try {
  await resetDatabase(url, { log: (m) => console.log(m) });
  console.log(`[reset] "${databaseName(url)}" dikosongkan dan dimigrasi ulang.`);
} catch (error) {
  console.error(`[reset] ${error.message}`);
  process.exitCode = 1;
}
