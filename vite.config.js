import { defineConfig } from 'vite';

// In development the optional Express API (server/index.js, port 3001) is proxied under /api.
export default defineConfig({
  server: { port: 5173, proxy: { '/api': 'http://localhost:3001' } },
  preview: { port: 4173 }
});
