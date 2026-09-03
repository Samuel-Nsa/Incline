// ═══════════════════════════════════════════════
//  GEO-FIBER map — Cesium ONT density heatmap
//  Cesium equivalent of heatLayer.ts's MapLibre circle layer.
//  Renders semi-transparent circles around ONTs; radius
//  grows with connection count. Uses PointPrimitiveCollection.
// ═══════════════════════════════════════════════
import * as Cesium from 'cesium';
import type { FiberNode, FiberEdge } from '@geofiber/core';

/**
 * Renders an ONT-coverage heatmap as translucent point primitives.
 */
export class HeatLayerCesium {
  private viewer: Cesium.Viewer;
  private points: Cesium.PointPrimitiveCollection;

  constructor(viewer: Cesium.Viewer) {
    this.viewer = viewer;
    this.points = this.viewer.scene.primitives.add(
      new Cesium.PointPrimitiveCollection(),
    );
  }

  /** Draw circles for ONTs; radius grows with connection count. */
  render(nodes: FiberNode[], edges: FiberEdge[]): void {
    this.points.removeAll();

    const deg: Record<string, number> = {};
    nodes.forEach((n) => (deg[n.id] = 0));
    edges.forEach((e) => {
      if (deg[e.a] !== undefined) deg[e.a]++;
      if (deg[e.b] !== undefined) deg[e.b]++;
    });

    nodes
      .filter((n) => n.type === 'ont')
      .forEach((n) => {
        const d = deg[n.id] ?? 0;
        this.points.add({
          position: Cesium.Cartesian3.fromDegrees(n.lng, n.lat),
          pixelSize: 40 + d * 4,
          color: Cesium.Color.fromAlpha(
            d > 1 ? Cesium.Color.fromCssColorString('#00e8b4')!
                  : Cesium.Color.fromCssColorString('#5b7fff')!,
            d > 1 ? 0.22 : 0.18,
          ),
          outlineWidth: 0,
          scaleByDistance: new Cesium.NearFarScalar(5e5, 1, 5e6, 0.3),
        });
      });
  }

  clear(): void {
    this.points.removeAll();
  }

  destroy(): void {
    this.viewer.scene.primitives.remove(this.points);
  }
}
