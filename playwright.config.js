import os from 'node:os';
import path from 'node:path';

import { defineConfig, devices } from '@playwright/test';

import { applyE2eEnv, E2E_BASE_URL, E2E_PORT } from './e2e/helpers/e2e-env.js';

// Paksa proses e2e (dan server web) memakai database tes.
const testDbUrl = applyE2eEnv();

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.js',
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: { baseURL: E2E_BASE_URL, trace: 'off' },
  webServer: {
    // Satu alamat seperti produksi: Express menyajikan API + hasil build frontend.
    command: 'pnpm build && node backend/src/server.js',
    url: `${E2E_BASE_URL}/api/health`,
    reuseExistingServer: false,
    timeout: 240_000,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      DATABASE_URL: testDbUrl,
      PORT: String(E2E_PORT),
      APP_URL: E2E_BASE_URL,
      // Fixture API mengirim X-Forwarded-For berbeda agar rate limit per IP tidak saling tabrak.
      TRUST_PROXY: 'true',
      LOG_LEVEL: 'warn',
      // Foto hasil e2e tidak masuk folder upload dev.
      UPLOAD_DIR: path.join(os.tmpdir(), 'survei-v2-e2e-uploads'),
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
});
