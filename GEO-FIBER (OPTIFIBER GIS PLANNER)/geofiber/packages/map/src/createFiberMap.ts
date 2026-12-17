// ═══════════════════════════════════════════════
//  GEO-FIBER map — MapLibre init + OSM basemap + Globe/3D support
// ═══════════════════════════════════════════════
import maplibre from 'maplibre-gl';

export const DEFAULT_CENTER: [number, number] = [3.384, 6.455]; // [lng,lat] Lagos
export const DEFAULT_ZOOM = 15;
export const DEFAULT_PITCH = 0; // 0 = 2D, >0 = 3D tilt
export const DEFAULT_BEARING = 0;

export type ProjectionMode = 'mercator' | 'globe';

export interface CreateFiberMapOptions {
  /** Projection mode: 'mercator' (flat 2D/3D) or 'globe' (true 3D globe like Cesium) */
  projection?: ProjectionMode;
  /** Enable 3D terrain (works with both projections) */
  enable3D?: boolean;
  /** Initial pitch (tilt) in degrees, 0-85 */
  pitch?: number;
  /** Initial bearing (rotation) in degrees */
  bearing?: number;
}

/**
 * Create the fiber planner map with OpenStreetMap basemap.
 * Supports:
 * - 2D Mercator (default)
 * - 3D Mercator with terrain (enable3D=true)
 * - True 3D Globe projection (projection='globe') — like Cesium!
 */
export function createFiberMap(
  container: HTMLElement,
  options: CreateFiberMapOptions = {}
): maplibre.Map {
  const {
    projection = 'mercator',
    enable3D = false,
    pitch = DEFAULT_PITCH,
    bearing = DEFAULT_BEARING
  } = options;

  // Base style with OSM raster tiles
  const style: Record<string, unknown> = {
    version: 8,
    sources: {
      osm: {
        type: 'raster',
        tiles: [
          'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
          'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
          'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        attribution: '© OpenStreetMap contributors',
      },
    },
    layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
  };

  // Add 3D terrain if enabled (works with both projections)
  if (enable3D) {
    // MapLibre Demotiles terrain (free, global coverage)
    (style.sources as Record<string, unknown>).terrain = {
      type: 'raster-dem',
      tiles: [
        'https://demotiles.maplibre.org/terrain-tiles/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
      maxzoom: 14,
      attribution: '© MapLibre Demotiles',
    };
    style.terrain = { source: 'terrain', exaggeration: 1.5 };
  }

  // Map options
  const mapOptions: maplibre.MapOptions & { projection?: { name: 'globe' } } = {
    container,
    style: style as maplibre.StyleSpecification,
    center: DEFAULT_CENTER,
    zoom: DEFAULT_ZOOM,
    pitch,
    bearing,
    attributionControl: { compact: true },
  };

  // Enable true globe projection (MapLibre GL JS v4+)
  if (projection === 'globe') {
    mapOptions.projection = { name: 'globe' };
  }

  return new maplibre.Map(mapOptions);
}
