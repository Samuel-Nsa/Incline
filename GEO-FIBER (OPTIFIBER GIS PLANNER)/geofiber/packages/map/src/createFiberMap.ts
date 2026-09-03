// ═══════════════════════════════════════════════
//  GEO-FIBER map — MapLibre init + OSM raster basemap
// ═══════════════════════════════════════════════
import maplibre from 'maplibre-gl';

export const DEFAULT_CENTER: [number, number] = [3.384, 6.455]; // [lng,lat] Lagos
export const DEFAULT_ZOOM = 15;

/**
 * Create the fiber planner map with an OpenStreetMap raster basemap.
 * (Same tiles fibermap_v3.html used; vector/3D can be added later.)
 */
export function createFiberMap(container: HTMLElement): maplibre.Map {
  return new maplibre.Map({
    container,
    style: {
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
    },
    center: DEFAULT_CENTER,
    zoom: DEFAULT_ZOOM,
    attributionControl: { compact: true },
  });
}
