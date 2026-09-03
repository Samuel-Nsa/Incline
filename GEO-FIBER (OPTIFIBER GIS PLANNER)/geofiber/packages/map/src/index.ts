// ═══════════════════════════════════════════════
//  @geofiber/map — public API
//  Exports both MapLibre (2D) and CesiumJS (3D) implementations.
//  The app toggles between them; Cesium is the primary 3D engine.
// ═══════════════════════════════════════════════
import 'maplibre-gl/dist/maplibre-gl.css';
import maplibre from 'maplibre-gl';

// ── MapLibre (2D fallback) ──────────────────────
export { maplibre };
export { createFiberMap, DEFAULT_CENTER as MAPLIBRE_DEFAULT_CENTER, DEFAULT_ZOOM } from './createFiberMap';
export { NodesLayer, type NodeHandlers } from './nodesLayer';
export { EdgesLayer } from './edgesLayer';
export { OsmLayer, type OsmCategory as MapLibreOsmCategory } from './osmLayer';
export { HeatLayer } from './heatLayer';
export { TempLine } from './tempLine';
export { PlacemarkLayer, type PlacemarkHandlers } from './placemarkLayer';

// ── CesiumJS (3D primary) ────────────────────────
export { createCesiumMap, DEFAULT_CENTER as CESIUM_DEFAULT_CENTER, DEFAULT_HEIGHT } from './cesiumMap';
export { getCameraHeading, getCameraPitch, getCameraRoll } from './cesiumMap';
export { type CesiumViewer, lngLatToCartographic, lngLatToCartesian, coordsToCartesian, coordsToCartesian3D } from './cesiumMap';
export { NodesLayerCesium, type NodeHandlers as NodeHandlersCesium } from './cesiumNodesLayer';
export { EdgesLayerCesium } from './cesiumEdgesLayer';
export { OsmLayerCesium, type OsmCategory as CesiumOsmCategory, type OvertureCategory } from './cesiumOsmLayer';
export { HeatLayerCesium } from './cesiumHeatLayer';
export { TempLineCesium } from './cesiumTempLine';
export { PlacemarkLayerCesium, type PlacemarkHandlers as PlacemarkHandlersCesium } from './cesiumPlacemarkLayer';
export { DEFAULT_CENTER } from './cesiumMap';
