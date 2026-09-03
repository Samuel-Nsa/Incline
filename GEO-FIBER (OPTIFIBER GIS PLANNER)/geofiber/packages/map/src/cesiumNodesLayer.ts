// ═══════════════════════════════════════════════
//  GEO-FIBER map — Cesium node markers (PointPrimitiveCollection)
//  Cesium equivalent of nodesLayer.ts's MapLibre Marker approach.
//  Small point primitives colored by node type, with selection glow.
// ═══════════════════════════════════════
import * as Cesium from 'cesium';
import type { FiberNode } from '@geofiber/core';
import { NODE_COLORS } from '@geofiber/core';

export interface NodeHandlers {
  onNodeClick: (node: FiberNode) => void;
  onNodeContext: (node: FiberNode) => void;
}

interface PickablePoint {
  primitive: Cesium.PointPrimitive;
  node: FiberNode;
}

/**
 * Renders fiber nodes as colored Cesium point primitives on the 3D globe.
 * Rebuilt on each change (node counts are small in planning).
 */
export class NodesLayerCesium {
  private viewer: Cesium.Viewer;
  private points: Cesium.PointPrimitiveCollection;
  private handlers: NodeHandlers;
  private handler: Cesium.ScreenSpaceEventHandler;
  private pickList: PickablePoint[] = [];

  constructor(viewer: Cesium.Viewer, handlers: NodeHandlers) {
    this.viewer = viewer;
    this.handlers = handlers;
    this.points = this.viewer.scene.primitives.add(
      new Cesium.PointPrimitiveCollection(),
    );
    this.handler = new Cesium.ScreenSpaceEventHandler(this.viewer.scene.canvas);
  }

  setNodes(nodes: FiberNode[], selectedId: string | null): void {
    this.points.removeAll();
    this.pickList = [];

    for (const n of nodes) {
      const selected = n.id === selectedId;
      const point = this.points.add({
        position: Cesium.Cartesian3.fromDegrees(n.lng, n.lat),
        color: Cesium.Color.fromCssColorString(NODE_COLORS[n.type])!,
        pixelSize: selected ? 18 : 12,
        outlineColor: Cesium.Color.fromCssColorString(selected ? '#dce8f5' : '#06090f')!,
        outlineWidth: 2.5,
        scaleByDistance: new Cesium.NearFarScalar(5e5, 1, 5e6, 0.5),
      });

      this.pickList.push({ primitive: point, node: n });
    }

    this.setupPicking();
  }

  private setupPicking(): void {
    // Pick node on click
    this.handler.setInputAction((movement: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
      const picked = this.viewer.scene.pick(movement.position);
      if (Cesium.defined(picked) && picked.primitive instanceof Cesium.PointPrimitive) {
        const entry = this.pickList.find((p) => p.primitive === picked.primitive);
        if (entry) {
          this.handlers.onNodeClick(entry.node);
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // Context menu on node
    this.handler.setInputAction((movement: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
      const picked = this.viewer.scene.pick(movement.position);
      if (Cesium.defined(picked) && picked.primitive instanceof Cesium.PointPrimitive) {
        const entry = this.pickList.find((p) => p.primitive === picked.primitive);
        if (entry) {
          this.handlers.onNodeContext(entry.node);
        }
      }
    }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);
  }

  /** Get the Cesium Cartesian3 for a node, for external use (e.g., temp line). */
  getNodePosition(nodeId: string): Cesium.Cartesian3 | undefined {
    const entry = this.pickList.find((p) => p.node.id === nodeId);
    return entry ? entry.primitive.position : undefined;
  }

  clear(): void {
    this.points.removeAll();
    this.pickList = [];
  }

  destroy(): void {
    this.handler.destroy();
    this.viewer.scene.primitives.remove(this.points);
  }
}
