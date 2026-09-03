# GEO-FIBER — OptiFiber GIS Planner

A free, open, **fiber-network planning** app for FTTH / GPON design — built
**"like GeoLibre"** (same modular npm-workspace layout, React + MapLibre),
but keeping its own purpose: designing optical-access topologies, not a general GIS.

## What it does
- Place **OLT / splitter / ONT / junction** nodes on a MapLibre map.
- Draw **direct** fiber or **road-snapped** fiber (OSRM routing).
- Optimize topology: **Dijkstra** shortest path and **Kruskal** minimum-spanning-tree backbone.
- Compute an **optical-loss budget** (GPON 28 dB max) and a **₦ cost estimate**.
- Pull **OpenStreetMap** context (roads / buildings / poles / ducts) via Overpass + Nominatim geocoding.
- **Validate** the network (orphans, splitter overload, budget exceeded, disconnected).
- **Export** GeoJSON, CSV, and a plaintext design report.
- (Optional) an **AI assistant (local Ollama)**: heuristic optimizer, natural-language command agent, and a planning chat — no API key required.

## Layout (mirrors GeoLibre)
```
packages/
  core/   pure-TS fiber domain logic (graph, analysis, geo, export, ai)
  map/    MapLibre glue (map init, node/edge/osm layers)
  ui/     React components + theme
apps/
  geofiber-desktop/   Vite + React app entry
```

## Develop
```bash
npm install          # installs all workspaces
npm run dev          # vite dev server (geofiber-desktop)
npm run build        # production build
npm run typecheck    # tsc -b across all packages
```
Optional: the AI assistant talks to a **local Ollama** server (default `http://localhost:11434`).
Start it with `ollama serve`, pull a model (`ollama pull llama3.1`), and optionally set
`VITE_OLLAMA_BASE` / `VITE_OLLAMA_MODEL` in `.env`. No API key is required.

Legacy prototype: `../fibermap_v3.html` (single-file Leaflet version — kept as reference).

## CesiumJS + 3D Tiles (Interactive Web Dashboards)

Integrate the GEO-FIBER network into a **CesiumJS** globe for photorealistic 3D dashboards.

- **CesiumJS** — Open-source JS library for 3D globes/maps (CesiumJS 2.x, ES modules).
- **OGC 3D Tiles** — Stream Google Maps Platform **Photorealistic 3D Tiles** (or any OGC 3D Tiles tileset) directly into Cesium.
- **Overlay GEO-FIBER data** — Export your network as 3D Tiles (or GeoJSON → 3D Tiles via Cesium ion / Tippecanoe / Tippecanoe-3dtiles) and drape it on the photorealistic mesh.
- **Interactive web dashboards** — Clients pan/tilt/zoom in a realistic 3D globe in the browser; toggle fiber layers, inspect splice loss, view splice budgets in 3D popups.

**Integration sketch (ESM)**

```js
import { Viewer, Cesium3DTileset, Cartesian3, Ion } from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";

Ion.defaultAccessToken = import.meta.env.VITE_CESIUM_ION_TOKEN;

const viewer = new Viewer("cesium-container", {
  terrain: Cesium.Terrain.fromWorldTerrain(),
});

// Google Photorealistic 3D Tiles
const tileset = await Cesium3DTileset.fromUrl(
  "https://tile.googleapis.com/v1/3dtiles/root.json?key=" + import.meta.env.VITE_GOOGLE_MAPS_API_KEY
);
viewer.scene.primitives.add(tileset);

// Overlay your GEO-FIBER network (GeoJSON → 3D Tiles via Cesium ion CLI, or CesiumGeoJsonDataSource)
const fiberLayer = await Cesium.CesiumGeoJsonDataSource.load(networkGeoJson, {
  clampToGround: true,
});
viewer.dataSources.add(fiberLayer);

viewer.zoomTo(tileset);
```

**Env vars to add**

```env
VITE_CESIUM_ION_TOKEN=your_cesium_ion_token
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

**Why this fits GEO-FIBER**

| Feature | Benefit |
|---------|---------|
| Photorealistic 3D Tiles | Real-world context (buildings, vegetation, terrain) for route planning |
| 3D Tiles overlay | Splice enclosures, splitters, ONTs as 3D models with metadata popups |
| Cesium Ion / 3D Tiles pipeline | Publish once → stream to any web dashboard, no heavy client installs |
| Time-dynamic styling | Color-code fibers by loss budget, status (planned/built/active) |
| Measurement tools | Measure splice-to-splice distance, elevation profile in 3D |

---

## CesiumGS Ecosystem Add-ons (from `github.com/CesiumGS`)

### 1. **cesiumjs-ai-starter-app** — LLM-Powered 3D Globe with Tool Calling
A production-ready template for **natural-language-driven 3D fiber dashboards**:

- **Split-execution model** — Viewer tools (`flyTo`, camera, entities) run in-browser; MCP/LLM tools run server-side (API key never reaches browser)
- **Human-in-the-loop** — `executeCesiumCode` requires approval before code executes
- **Structured tool calling** — Zod-schemed tools (`flyTo`, `executeCesiumCode`) with drift guards
- **Multi-provider** — OpenAI / Anthropic / Google via AI SDK
- **Quick start:
```bash
npx degit CesiumGS/cesiumjs-ai-starter-app geofiber-3d-ai
cd geofiber-3d-ai
cp .env.example .env
# Add VITE_CESIUM_ION_ACCESS_TOKEN + OPENAI_API_KEY (or ANTHROPIC_API_KEY)
docker compose up --build --wait
# Open http://localhost:8080
```

Use cases for GEO-FIBER:
- `"fly to the OLT at 3rd & Main"` → camera navigates
- `"highlight all fibers exceeding 20 dB loss"` → style tileset via `executeCesiumCode`
- `"show elevation profile from splitter S-12 to ONT-44"` → measurement tool

### 2. **3d-tiles-tools** — CLI Pipeline for 3D Tiles Production
Process your fiber network models into optimized, streamable 3D Tiles:

| Command | Purpose |
|---------|---------|
| `upgrade` | Convert legacy PNTS/B3DM/I3DM → glTF (3D Tiles 1.1) |
| `combine` | Inline external tileset refs into single tileset |
| `merge` / `mergeJson` | Combine multiple tilesets (e.g., fiber + buildings + terrain) |
| `optimizeB3dm` / `optimizeI3dm` | Draco compression via `gltf-pipeline` |
| `createTilesetJson` | Generate tileset.json from GLB files with georeferencing |
| `serve` | Local tileset server with CORS for dev |
| `convert` | Package as `.3tz` (single-file tileset) for Cesium Ion |

Pipeline example (fiber network → production tileset):
```bash
# 1. Convert GeoJSON fiber routes → GLB models (Blender / tippecanoe-3dtiles)
# 2. Create tileset.json
npx 3d-tiles-tools createTilesetJson -i ./fiber-glbs -o ./tileset.json --georeferenced

# 3. Upgrade to 3D Tiles 1.1, compress with Draco
npx 3d-tiles-tools upgrade -i ./tileset.json -o ./tileset-1.1.json
npx 3d-tiles-tools optimizeB3dm -i ./tileset-1.1.json -o ./tileset-opt.json --draco

# 4. Package for Cesium Ion
npx 3d-tiles-tools convert -i ./tileset-opt.json -o ./fiber-network.3tz
```

### 3. **gltf-pipeline** — glTF/GLB Optimization & Compression
Shrink your fiber asset payloads (splice closures, poles, cabinets, ONTs):

```bash
# glTF → glb (single file)
gltf-pipeline -i splice-closure.gltf -o splice-closure.glb -b

# Draco mesh compression (70-90% size reduction)
gltf-pipeline -i splice-closure.gltf -o splice-closure-draco.gltf -d \
  --draco.compressionLevel 10 --draco.quantizePositionBits 11

# Separate textures for CDN caching
gltf-pipeline -i splice-closure.gltf -o ./out/ -t
```

Node API for build integration:
```js
import { processGltf } from "gltf-pipeline";

await processGltf(gltf, {
  dracoOptions: { compressionLevel: 10 },
  separateTextures: true,
});
```

### 4. **cesiumjs-skills** — Curated Agent Skills
Pre-built Zod-schemed skills for CesiumJS APIs (compose into fiber workflows):
- `cesiumjs-entities` — Load GeoJSON/KML/CZML/GPX (your fiber GeoJSON exports)
- `cesiumjs-3d-tiles` — Style tilesets, query metadata, filter by property
- `cesiumjs-terrain-environment` — Terrain queries, viewshed, elevation profiles
- `cesiumjs-spatial-math` — Coordinate conversions, ellipsoid math, projections
- `cesiumjs-imagery` — Base layers, imagery providers

---

## Recommended Integration Path for GEO-FIBER

| Phase | Goal | Tools |
|-------|------|-------|
| **1. Prototype** | Embed Cesium viewer in React app, load Google 3D Tiles + fiber GeoJSON | `cesium`, `@cesium-ai/tools-schemas` |
| **2. 3D Assets** | Model splice closures, splitters, poles as GLB → optimize with Draco | `gltf-pipeline`, Blender |
| **3. Tileset Pipeline** | Convert fiber GLBs → 3D Tiles → package as `.3tz` → upload to Cesium Ion | `3d-tiles-tools` |
| **4. AI Dashboard** | Fork `cesiumjs-ai-starter-app`, add fiber-specific tools (`highlightOverBudget`, `tracePath`, `elevationProfile`) | `cesiumjs-ai-starter-app`, custom tools |
| **5. Production** | Host tilesets on Cesium Ion, serve web dashboard, embed in client portals | Cesium Ion, your Vite/React build |

---

## Env Vars for Full Stack

```env
# Core (already in .env.example)
VITE_OLLAMA_BASE=http://localhost:11434
VITE_OLLAMA_MODEL=phi3.5:latest

# Cesium / 3D Tiles
VITE_CESIUM_ION_TOKEN=your_ion_token
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_key

# AI Dashboard (server-side only — never VITE_ prefix)
OPENAI_API_KEY=sk-...           # or ANTHROPIC_API_KEY
AI_PROVIDER=openai              # openai | anthropic | google
```
