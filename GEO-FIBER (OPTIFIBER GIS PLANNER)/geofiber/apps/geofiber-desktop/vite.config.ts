import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: true },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          cesium: ['cesium'],
          maplibre: ['maplibre-gl'],
        },
      },
    },
  },
  // Load .env from the monorepo root so VITE_OLLAMA_BASE / VITE_OLLAMA_MODEL
  // are picked up when the dev server runs from apps/geofiber-desktop.
  envDir: '../..',
  resolve: {
    alias: {
      '~cesium': resolve(__dirname, './node_modules/cesium'),
    },
  },
  define: {
    // Cesium checks for CESIUM_BUILD env var to decide whether to use
    // the minified or debug build — we want minified for production.
    'process.env.CESIUM_BUILD': '"production"',
    // Vite + Cesium need process.env to be defined (avoids build errors)
    'process.env': {},
  },
  optimizeDeps: {
    exclude: ['cesium'],
    // Cesium and its dependencies use several CommonJS/UMD packages that
    // Vite's runtime ESM wrapper can't always give a proper `default` export:
    //  - mersenne-twister: CommonJS module for procedural noise / random gen
    //  - urijs: UMD module (module.exports = factory(...)) used by Cesium
    //    for URL/URI manipulation. Without pre-bundling, Vite serves
    //    urijs/src/URI.js as ESM but the UMD wrapper doesn't expose a
    //    `default` export, so `import Uri from 'urijs'` fails.
    //  - nosleep.js: CommonJS module (module.exports = NoSleep) used by
    //    Cesium's VRButton. Without pre-bundling, Vite serves
    //    nosleep.js/src/index.js as ESM but there's no `default` export,
    //    so `import NoSleep from 'nosleep.js'` fails.
    // Pre-bundling with esbuild ensures proper default-export interop.
    include: ['mersenne-twister', 'urijs', 'grapheme-splitter', 'bitmap-sdf', 'lerc', 'nosleep.js'],
  },
});
