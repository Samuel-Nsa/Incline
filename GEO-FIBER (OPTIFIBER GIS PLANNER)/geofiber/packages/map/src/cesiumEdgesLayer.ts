// ═══════════════════════════════════════════════
//  GEO-FIBER map — Cesium fiber edges (PolylineCollection)
//  Cesium equivalent of edgesLayer.ts's MapLibre GeoJSON line source.
//  All fiber spans live in one collection; highlighting is a repaint.
// ═══════════════════════════════════════════════
import * as Cesium from 'cesium';
import type { FiberNode, FiberEdge } from '@geofiber/core';
import { EDGE_COLORS } from '@geofiber/core';

type Mode = 'normal' | 'path' | 'mst';

/**
 * Renders fiber spans as Cesium polylines on the 3D globe.
 * Supports normal/path-highlight/mst-highlight modes via repaint.
 */
export class EdgesLayerCesium {
  private viewer: Cesium.Viewer;
  private polylines: Cesium.PolylineCollection;
  private edges: FiberEdge[] = [];
  private nodes: Map<string, FiberNode> = new Map();
  private highlight = new Set<string>();
  private mode: Mode = 'normal';

  constructor(viewer: Cesium.Viewer) {
    this.viewer = viewer;
    this.polylines = this.viewer.scene.primitives.add(
      new Cesium.PolylineCollection(),
    );
  }

  setData(nodes: FiberNode[], edges: FiberEdge[]): void {
    this.nodes = new Map(nodes.map((n) => [n.id, n]));
    this.edges = edges;
    this.draw();
  }

  /** Dijkstra shortest path (amber, width 4). */
  setPath(ids: string[]): void {
    this.mode = 'path';
    this.highlight = new Set(ids);
    this.draw();
  }

  /** Kruskal MST (blue tree, width 3.5; others dimmed). */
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
    this.polylines.removeAll();

    for (const e of this.edges) {
      const { color, width } = this.styleFor(e);
      const coords = this.coords(e);
      if (coords.length === 0) continue;

      this.polylines.add({
        positions: Cesium.Cartesian3.fromDegreesArrayHeights(coords),
        width,
        material: Cesium.Color.fromCssColorString(color),
        clampToGround: true,
        granularity: Cesium.Math.toRadians(0.5),
      });
    }
  }

  private coords(e: FiberEdge): number[] {
    const a = this.nodes.get(e.a);
    const b = this.nodes.get(e.b);
    if (e.snapped && e.coords) {
      return e.coords.flatMap(([lng, lat]) => [lng, lat, 0]);
    }
    if (a && b) return [a.lng, a.lat, 0, b.lng, b.lat, 0];
    return [];
  }

  private styleFor(e: FiberEdge): { color: string; width: number } {
    const inHi = this.highlight.has(e.id);
    if (this.mode === 'path')
      return inHi
        ? { color: EDGE_COLORS.path, width: 4 }
        : { color: e.snapped ? EDGE_COLORS.snapped : EDGE_COLORS.direct, width: e.snapped ? 2.5 : 2 };
    if (this.mode === 'mst')
      return inHi
        ? { color: EDGE_COLORS.mst, width: 3.5 }
        : { color: EDGE_COLORS.pruned, width: 1 };
    return e.snapped
      ? { color: EDGE_COLORS.snapped, width: 2.5 }
      : { color: EDGE_COLORS.direct, width: 2 };
  }

  clear(): void {
    this.edges = [];
    this.highlight.clear();
    this.mode = 'normal';
    this.draw();
  }

  destroy(): void {
    this.viewer.scene.primitives.remove(this.polylines);
  }
}
