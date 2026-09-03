// ═══════════════════════════════════════════════
//  GEO-FIBER map — fiber edges (GeoJSON line source)
//  Replaces fibermap_v3.html's per-edge L.polyline. One source
//  + line layer; color/width driven by per-feature properties.
// ═══════════════════════════════════════════════
import maplibre from 'maplibre-gl';
import type { FiberNode, FiberEdge } from '@geofiber/core';
import { EDGE_COLORS } from '@geofiber/core';

type Mode = 'normal' | 'path' | 'mst';

interface EdgeFeature {
  type: 'Feature';
  properties: { id: string; color: string; w: number };
  geometry: { type: 'LineString'; coordinates: [number, number][] };
}

/**
 * All fiber spans live in one GeoJSON source. Highlighting (Dijkstra
 * path / Kruskal tree) is just a repaint of per-feature props.
 */
export class EdgesLayer {
  private map: maplibre.Map;
  private edges: FiberEdge[] = [];
  private nodes: Map<string, FiberNode> = new Map();
  private highlight = new Set<string>();
  private mode: Mode = 'normal';

  static readonly SOURCE = 'fiber-edges';

  constructor(map: maplibre.Map) {
    this.map = map;
    if (!map.getSource(EdgesLayer.SOURCE)) {
      map.addSource(EdgesLayer.SOURCE, { type: 'geojson', data: emptyFC() });
      map.addLayer({
        id: 'fiber-edges-layer',
        type: 'line',
        source: EdgesLayer.SOURCE,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['get', 'w'],
          'line-opacity': 0.9,
        },
      });
    }
  }

  setData(nodes: FiberNode[], edges: FiberEdge[]): void {
    this.nodes = new Map(nodes.map((n) => [n.id, n]));
    this.edges = edges;
    this.draw();
  }

  /** Dijkstra shortest path (amber, weight 4). */
  setPath(ids: string[]): void {
    this.mode = 'path';
    this.highlight = new Set(ids);
    this.draw();
  }

  /** Kruskal MST (blue tree, weight 3.5; others dimmed/dashed). */
  setMST(treeIds: string[]): void {
    this.mode = 'mst';
    this.highlight = new Set(treeIds);
    this.draw();
  }

  /** Back to base styling (snapped vs direct). */
  setNormal(): void {
    this.mode = 'normal';
    this.highlight.clear();
    this.draw();
  }

  private draw(): void {
    const src = this.map.getSource(EdgesLayer.SOURCE) as maplibre.GeoJSONSource;
    if (!src) return;
    const features: EdgeFeature[] = this.edges.map((e) => {
      const { color, w } = this.styleFor(e);
      return { type: 'Feature', properties: { id: e.id, color, w }, geometry: { type: 'LineString', coordinates: this.coords(e) } };
    });
    src.setData({ type: 'FeatureCollection', features });
  }

  private coords(e: FiberEdge): [number, number][] {
    const a = this.nodes.get(e.a);
    const b = this.nodes.get(e.b);
    if (e.snapped && e.coords) return e.coords;
    if (a && b) return [[a.lng, a.lat], [b.lng, b.lat]];
    return [];
  }

  private styleFor(e: FiberEdge): { color: string; w: number } {
    const inHi = this.highlight.has(e.id);
    if (this.mode === 'path') return inHi ? { color: EDGE_COLORS.path, w: 4 } : { color: e.snapped ? EDGE_COLORS.snapped : EDGE_COLORS.direct, w: e.snapped ? 2.5 : 2 };
    if (this.mode === 'mst')
      return inHi
        ? { color: EDGE_COLORS.mst, w: 3.5 }
        : { color: EDGE_COLORS.pruned, w: 1 };
    return e.snapped
      ? { color: EDGE_COLORS.snapped, w: 2.5 }
      : { color: EDGE_COLORS.direct, w: 2 };
  }

  clear(): void {
    this.edges = [];
    this.highlight.clear();
    this.mode = 'normal';
    this.draw();
  }
}

function emptyFC(): GeoJSON.FeatureCollection {
  return { type: 'FeatureCollection', features: [] };
}
