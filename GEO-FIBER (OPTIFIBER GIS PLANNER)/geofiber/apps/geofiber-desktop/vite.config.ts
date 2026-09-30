import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { statSync, readFileSync, mkdirSync, readdirSync, copyFileSync } from 'fs';

// ── Cesium assets helper ───────────────────────────────────────────
// Cesium runtime assets (Workers, Assets, Widgets, ThirdParty) live in
// node_modules/cesium/Build/CesiumUnminified/. The Vite dev server doesn't
// serve files from outside the public/ directory — it falls back to index.html
// (the SPA entry). This plugin serves Cesium's assets at /cesium/ in dev and
// copies them to dist/cesium/ during builds so the production bundle resolves
// the same URLs Cesium generates internally from CESIUM_BASE_URL.
const cesiumSrc = resolve(__dirname, '../../node_modules/cesium/Build/CesiumUnminified');
const cesiumUrlPath = '/cesium';

function serveCesiumAssets() {
  return {
    name: 'serve-cesium-assets',
    configureServer(server) {
      // Serve Cesium runtime assets from node_modules at /cesium/…
      server.middlewares.use((req, res, next) => {
        if (!req.url || !req.url.startsWith(cesiumUrlPath)) return next();
        const relPath = req.url.slice(cesiumUrlPath.length); // e.g. /Assets/foo.json
        const filePath = resolve(cesiumSrc, '.' + relPath);
        try {
          const stat = statSync(filePath);
          if (!stat.isFile()) {
            next();
            return;
          }
          const ext = filePath.slice(filePath.lastIndexOf('.') + 1).toLowerCase();
          const typeMap: Record<string, string> = {
            js: 'application/javascript',
            json: 'application/json',
            css: 'text/css',
            png: 'image/png',
            jpg: 'image/jpeg',
            jpeg: 'image/jpeg',
            gif: 'image/gif',
            svg: 'image/svg+xml',
            wasm: 'application/wasm',
          };
          res.setHeader('Content-Type', typeMap[ext] || 'application/octet-stream');
          res.end(readFileSync(filePath));
        } catch {
          next();
        }
      });
    },
    generateBundle() {
      // Copy the runtime-only directories into dist/cesium/
      const dirs = ['Assets', 'Workers', 'Widgets', 'ThirdParty'];
      for (const dir of dirs) {
        const srcDir = resolve(cesiumSrc, dir);
        const outDir = resolve(__dirname, 'dist', 'cesium', dir);
        copyDirSync(srcDir, outDir);
      }
    },
  };
}

function copyDirSync(src: string, dest: string) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const srcPath = resolve(src, entry.name);
    const destPath = resolve(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      copyFileSync(srcPath, destPath);
    }
  }
}

// Load .env from the monorepo root so VITE_OLLAMA_BASE / VITE_OLLAMA_MODEL
// are picked up when the dev server runs from apps/geofiber-desktop.
export default defineConfig({
  plugins: [react(), serveCesiumAssets()],
  server: {
    port: 5173,
    host: true,
    fs: {
      // Allow serving from the project root (index.html, src/) AND Cesium's
      // runtime assets from the workspace root node_modules.
      // IMPORTANT: explicitly setting `fs.allow` REPLACES Vite's default,
      // which otherwise auto-allowlists the project root (`searchForWorkspaceRoot`).
      // Forgetting to include '.' here means index.html is rejected with a
      // 403 Restricted and the whole app fails to load.
      allow: ['.', '../../node_modules/cesium/Build/CesiumUnminified'],
    },
  },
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
  envDir: '../..',
  resolve: {
    alias: {
      // Cesium is hoisted to the workspace root node_modules, not local to the
      // app — point the alias at the real location so `~cesium/...` imports
      // resolve (it's currently unused, but kept correct for future use).
      '~cesium': resolve(__dirname, '../../node_modules/cesium'),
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
