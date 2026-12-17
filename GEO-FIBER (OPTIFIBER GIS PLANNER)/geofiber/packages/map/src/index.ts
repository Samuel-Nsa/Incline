// ═══════════════════════════════════════════════
//  @geofiber/map — public API
//  Exports MapLibre (2D/3D/Globe) implementation for fiber network planning.
// ═══════════════════════════════════════════════
import 'maplibre-gl/dist/maplibre-gl.css';
import maplibre from 'maplibre-gl';

// ── MapLibre (2D/3D/Globe) ───────────────────────────────────
export { maplibre };
export { createFiberMap, DEFAULT_CENTER, DEFAULT_ZOOM, DEFAULT_PITCH, DEFAULT_BEARING } from './createFiberMap';
export type { ProjectionMode } from './createFiberMap';
export { NodesLayer, type NodeHandlers } from './nodesLayer';
export { EdgesLayer } from './edgesLayer';
export { OsmLayer, type OsmCategory } from './osmLayer';
export { HeatLayer } from './heatLayer';
export { TempLine } from './tempLine';
export { PlacemarkLayer, type PlacemarkHandlers } from './placemarkLayer';
