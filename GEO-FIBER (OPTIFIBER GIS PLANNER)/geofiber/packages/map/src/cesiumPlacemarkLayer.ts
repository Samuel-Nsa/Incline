// ═══════════════════════════════════════════════
//  GEO-FIBER map — Cesium placemark markers (BillboardCollection)
//  Cesium equivalent of placemarkLayer.ts's MapLibre markers.
//  Pin-style billboards for site/landmark/reference/note annotations.
// ═══════════════════════════════════════════════
import * as Cesium from 'cesium';
import type { Placemark } from '@geofiber/core';
import { PLACEMARK_COLORS } from '@geofiber/core';
import { DEFAULT_CENTER } from './cesiumMap';

export interface PlacemarkHandlers {
  onPlacemarkClick: (placemark: Placemark) => void;
  onPlacemarkContext: (placemark: Placemark) => void;
}

interface PickableBillboard {
  primitive: Cesium.Billboard;
  placemark: Placemark;
}

/** SVG pin path used as a billboard image for placemark markers. */
const PIN_SVG = (color: string) =>
  `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 7 12 7s2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="${color}"/><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 7 12 7s2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="${color}" stroke="white" stroke-width="0.5"/></svg>`)}`;

/**
 * Renders placemark annotations as colored pin billboards on the 3D globe.
 */
export class PlacemarkLayerCesium {
  private viewer: Cesium.Viewer;
  private billboards: Cesium.BillboardCollection;
  private handlers: PlacemarkHandlers;
  private handler: Cesium.ScreenSpaceEventHandler;
  private pickList: PickableBillboard[] = [];
  private pinCache: Map<string, string> = new Map();

  constructor(viewer: Cesium.Viewer, handlers: PlacemarkHandlers) {
    this.viewer = viewer;
    this.handlers = handlers;
    this.billboards = this.viewer.scene.primitives.add(
      new Cesium.BillboardCollection(),
    );
    this.handler = new Cesium.ScreenSpaceEventHandler(this.viewer.scene.canvas);
  }

  setPlacemarks(placemarks: Placemark[], selectedId: string | null): void {
    this.billboards.removeAll();
    this.pickList = [];

    for (const p of placemarks) {
      const selected = p.id === selectedId;
      const color = PLACEMARK_COLORS[p.type];

      const bb = this.billboards.add({
        position: Cesium.Cartesian3.fromDegrees(p.lng, p.lat, 10),
        image: this.getPinImage(color),
        scale: selected ? 1.2 : 1.0,
        // pixelSize is deprecated; use scale instead
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        scaleByDistance: new Cesium.NearFarScalar(5e5, 1, 5e6, 0.5),
      });

      this.pickList.push({ primitive: bb, placemark: p });
    }

    this.setupPicking();
  }

  private getPinImage(color: string): string {
    if (!this.pinCache.has(color)) {
      this.pinCache.set(color, PIN_SVG(color));
    }
    return this.pinCache.get(color)!;
  }

  private setupPicking(): void {
    this.handler.setInputAction((movement: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
      const picked = this.viewer.scene.pick(movement.position);
      if (Cesium.defined(picked) && picked.primitive instanceof Cesium.Billboard) {
        const entry = this.pickList.find((p) => p.primitive === picked.primitive);
        if (entry) {
          this.handlers.onPlacemarkClick(entry.placemark);
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    this.handler.setInputAction((movement: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
      const picked = this.viewer.scene.pick(movement.position);
      if (Cesium.defined(picked) && picked.primitive instanceof Cesium.Billboard) {
        const entry = this.pickList.find((p) => p.primitive === picked.primitive);
        if (entry) {
          this.handlers.onPlacemarkContext(entry.placemark);
        }
      }
    }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);
  }

  clear(): void {
    this.billboards.removeAll();
    this.pickList = [];
  }

  destroy(): void {
    this.handler.destroy();
    this.viewer.scene.primitives.remove(this.billboards);
  }
}

// Re-export for convenience
export { DEFAULT_CENTER };
