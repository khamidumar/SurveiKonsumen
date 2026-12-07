import { afterAll } from 'vitest';

import { applyTestEnv } from './load-test-env.js';

applyTestEnv();

afterAll(async () => {
  const { closePool } = await import('../db/pool.js');
  await closePool();
});
