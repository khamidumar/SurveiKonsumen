import pg from 'pg';

import { requireDatabaseUrl } from './lib/cli-env.js';
import { databaseName } from './lib/guard.js';
import { runDemoSeed } from './lib/seed-demo.js';

const url = requireDatabaseUrl();
const client = new pg.Client({ connectionString: url, application_name: 'survei-seed-demo' });
try {
  await client.connect();
  const r = await runDemoSeed(client, { yes: process.argv.includes('--yes'), databaseUrl: url });
  console.log(
    `[seed:demo] "${databaseName(url)}": ${r.deleted} demo lama dihapus, ${r.respondents} responden demo, ${r.orders} order.`,
  );
} catch (error) {
  console.error(`[seed:demo] ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
