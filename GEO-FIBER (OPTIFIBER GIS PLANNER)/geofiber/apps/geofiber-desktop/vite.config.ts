import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// Load .env from the monorepo root so VITE_OLLAMA_BASE / VITE_OLLAMA_MODEL
// are picked up when the dev server runs from apps/geofiber-desktop.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    fs: {
      // Allow serving from the project root (index.html, src/)
      allow: ['.'],
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          maplibre: ['maplibre-gl'],
        },
      },
    },
  },
  envDir: '../..',
  optimizeDeps: {
    // MapLibre and its dependencies work fine without special pre-bundling
  },
});
