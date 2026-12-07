import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/tests/**/*.test.js'],
    setupFiles: ['./src/tests/setup.js'],
    globalSetup: ['./src/tests/global-setup.js'],
    // Semua file tes integrasi berbagi satu database; jalankan berurutan.
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 60000,
    passWithNoTests: false,
  },
});
