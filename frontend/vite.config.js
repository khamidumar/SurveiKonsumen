import { fileURLToPath, URL } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { defineConfig, loadEnv } from 'vite';

const frontendRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  // Dari frontend/.env. Bila PORT di backend/.env bukan 3000, isi VITE_BACKEND_URL.
  const env = loadEnv(mode, frontendRoot, '');
  const backend = env.VITE_BACKEND_URL || 'http://localhost:3000';

  return {
    plugins: [vue()],
    envPrefix: 'VITE_PUBLIC_',
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      // DEV_HOST=0.0.0.0 membuka dev server ke jaringan lokal (coba dari HP). Bawaan: hanya laptop ini.
      host: env.DEV_HOST || 'localhost',
      port: 5173,
      strictPort: true,
      // Izinkan akses lewat tunnel ngrok (`pnpm dev:ngrok`); Vite menolak Host asing secara bawaan.
      allowedHosts: ['.ngrok-free.dev', '.ngrok-free.app', '.ngrok.app', '.ngrok.io'],
      proxy: {
        // Browser hanya melihat satu origin (alamat Vite); Vite meneruskan ke Express.
        '/api': { target: backend, changeOrigin: false },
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
