import pg from 'pg';

import { requireDatabaseUrl } from './lib/cli-env.js';
import { databaseName } from './lib/guard.js';
import { runSeed } from './lib/seed.js';

const url = requireDatabaseUrl();
const client = new pg.Client({ connectionString: url, application_name: 'survei-seed' });
try {
  await client.connect();
  const result = await runSeed(client);
  // Password tidak pernah dicetak.
  console.log(
    `[seed] "${databaseName(url)}": ${result.questions} soal, ${result.products} produk, setting, admin (idempoten).`,
  );
} catch (error) {
  console.error(`[seed] ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
