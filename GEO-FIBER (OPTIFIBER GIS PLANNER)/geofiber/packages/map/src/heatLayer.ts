// ═════════════════════════════════════════════
//  GEO-FIBER map — ONT density heatmap
//  Circles around ONTs, radius/opacity by connection degree.
//  Ported from fibermap_v3.html refreshHeatmap().
// ═════════════════════════════════════════════
import maplibre from 'maplibre-gl';
import type { FiberNode, FiberEdge } from '@geofiber/core';

/** Renders an ONT-coverage heatmap as a circle layer. */
export class HeatLayer {
  private map: maplibre.Map;
  private added = false;

  constructor(map: maplibre.Map) {
    this.map = map;
  }

  private ensure(): void {
    if (this.added) return;
    this.map.addSource('fiber-heat', { type: 'geojson', data: empty() });
    this.map.addLayer({
      id: 'fiber-heat-layer',
      type: 'circle',
      source: 'fiber-heat',
      paint: {
        'circle-radius': ['get', 'r'],
        'circle-color': ['get', 'c'],
        'circle-opacity': ['get', 'o'],
        'circle-stroke-width': 0,
      },
    });
    this.added = true;
  }

  /** Draw circles for ONTs; radius grows with connection count. */
  render(nodes: FiberNode[], edges: FiberEdge[]): void {
    this.ensure();
    const deg: Record<string, number> = {};
    nodes.forEach((n) => (deg[n.id] = 0));
    edges.forEach((e) => {
      if (deg[e.a] !== undefined) deg[e.a]++;
      if (deg[e.b] !== undefined) deg[e.b]++;
    });
    const f = nodes
      .filter((n) => n.type === 'ont')
      .map((n) => {
        const d = deg[n.id] ?? 0;
        return {
          type: 'Feature' as const,
          properties: {
            r: 120 + d * 60,
            c: d > 1 ? 'rgba(0,232,180,0.22)' : 'rgba(91,127,255,0.18)',
            o: d > 1 ? 0.7 : 0.55,
          },
          geometry: { type: 'Point' as const, coordinates: [n.lng, n.lat] },
        };
      });
    (this.map.getSource('fiber-heat') as maplibre.GeoJSONSource).setData({
      type: 'FeatureCollection',
      features: f,
    });
  }

  clear(): void {
    if (!this.added) return;
    (this.map.getSource('fiber-heat') as maplibre.GeoJSONSource)?.setData(empty());
  }
}

function empty(): GeoJSON.FeatureCollection {
  return { type: 'FeatureCollection', features: [] };
}
