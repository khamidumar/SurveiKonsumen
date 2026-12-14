import { fileURLToPath, URL } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { defineConfig, loadEnv } from 'vite';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig(({ mode }) => {
  // PORT backend dibaca dari .env di akar repo (sama dengan yang dipakai Express).
  const rootEnv = loadEnv(mode, repoRoot, '');
  const backend = rootEnv.VITE_BACKEND_URL || `http://localhost:${rootEnv.PORT || 3000}`;

  return {
    plugins: [vue()],
    envDir: repoRoot,
    envPrefix: 'VITE_PUBLIC_',
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      // DEV_HOST=0.0.0.0 membuka dev server ke jaringan lokal (coba dari HP). Bawaan: hanya laptop ini.
      host: rootEnv.DEV_HOST || 'localhost',
      port: 5173,
      strictPort: true,
      // Izinkan akses lewat tunnel ngrok (`pnpm dev:ngrok`); Vite menolak Host asing secara bawaan.
      allowedHosts: ['.ngrok-free.dev', '.ngrok-free.app', '.ngrok.app', '.ngrok.io'],
      proxy: {
        // Browser hanya melihat satu origin (alamat Vite); Vite meneruskan ke Express.
        '/api': { target: backend, changeOrigin: false, ws: true },
        '/uploads': { target: backend, changeOrigin: false },
      },
    },
    build: { outDir: 'dist', emptyOutDir: true },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.js'],
      passWithNoTests: true,
    },
  };
});
