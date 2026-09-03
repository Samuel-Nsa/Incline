// ═══════════════════════════════════════════════
//  GEO-FIBER map — OSM context overlay (Overpass → layers)
//  roads = line, buildings = fill, poles = circle. Faithful to
//  fibermap_v3.html's renderOSM, ported to GeoJSON sources.
// ═══════════════════════════════════════════════
import maplibre from 'maplibre-gl';
import type { OsmFeatures } from '@geofiber/core';

type FC = GeoJSON.FeatureCollection;

/** Categories that can be toggled independently. */
export type OsmCategory = 'roads' | 'buildings' | 'poles' | 'duct';

/**
 * Renders OpenStreetMap context fetched via Overpass.
 * Toggle visibility per category with setVisible().
 */
export class OsmLayer {
  private map: maplibre.Map;
  private added = false;

  constructor(map: maplibre.Map) {
    this.map = map;
  }

  private ensure(): void {
    if (this.added) return;
    this.map.addSource('osm-roads', { type: 'geojson', data: empty() });
    this.map.addSource('osm-buildings', { type: 'geojson', data: empty() });
    this.map.addSource('osm-poles', { type: 'geojson', data: empty() });
    this.map.addSource('osm-ducts', { type: 'geojson', data: empty() });
    this.map.addLayer({ id: 'osm-roads-layer', type: 'line', source: 'osm-roads', paint: { 'line-color': '#1f3050', 'line-width': 1.5, 'line-opacity': 0.9 } });
    this.map.addLayer({ id: 'osm-buildings-layer', type: 'fill', source: 'osm-buildings', paint: { 'fill-color': '#0f1d2d', 'fill-outline-color': '#182436', 'fill-opacity': 0.6 } });
    this.map.addLayer({ id: 'osm-poles-layer', type: 'circle', source: 'osm-poles', paint: { 'circle-radius': 2.5, 'circle-color': '#f5a623', 'circle-opacity': 0.9 } });
    this.map.addLayer({ id: 'osm-ducts-layer', type: 'line', source: 'osm-ducts', paint: { 'line-color': '#4a6fa5', 'line-width': 1, 'line-opacity': 0.7, 'line-dasharray': [4, 3] } });
    this.added = true;
  }

  render(f: OsmFeatures): void {
    this.ensure();
    (this.map.getSource('osm-roads') as maplibre.GeoJSONSource).setData(polysToFC(f.roads));
    (this.map.getSource('osm-buildings') as maplibre.GeoJSONSource).setData(polysToFC(f.buildings));
    (this.map.getSource('osm-poles') as maplibre.GeoJSONSource).setData({
      type: 'FeatureCollection',
      features: f.poles.map((p) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } })),
    });
    (this.map.getSource('osm-ducts') as maplibre.GeoJSONSource).setData(polysToFC(f.ducts));
  }

  setVisible(cat: OsmCategory, on: boolean): void {
    const id = `osm-${cat}-layer`;
    if (this.map.getLayer(id)) this.map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
  }

  clear(): void {
    if (!this.added) return;
    (this.map.getSource('osm-roads') as maplibre.GeoJSONSource)?.setData(empty());
    (this.map.getSource('osm-buildings') as maplibre.GeoJSONSource)?.setData(empty());
    (this.map.getSource('osm-poles') as maplibre.GeoJSONSource)?.setData(empty());
    (this.map.getSource('osm-ducts') as maplibre.GeoJSONSource)?.setData(empty());
  }
}

function polysToFC(polys: [number, number][][]): FC {
  return {
    type: 'FeatureCollection',
    features: polys.map((c) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c } })),
  };
}
function empty(): FC {
  return { type: 'FeatureCollection', features: [] };
}
