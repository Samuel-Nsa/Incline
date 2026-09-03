// ═══════════════════════════════════════════════
//  GEO-FIBER map — Cesium rubber-band preview line
//  Cesium equivalent of tempLine.ts's MapLibre dashed line.
//  Shows a line from a fixed start point to the cursor while
//  drawing fiber. Uses a single Cesium polyline primitive.
// ═══════════════════════════════════════════════
import * as Cesium from 'cesium';

/** Shows a dashed line from a fixed start point to the cursor. */
export class TempLineCesium {
  private viewer: Cesium.Viewer;
  private polylines: Cesium.PolylineCollection;
  private start: [number, number] | null = null;

  constructor(viewer: Cesium.Viewer) {
    this.viewer = viewer;
    this.polylines = this.viewer.scene.primitives.add(
      new Cesium.PolylineCollection(),
    );
  }

  show(start: [number, number]): void {
    this.start = [start[0], start[1]];
    this.draw();
  }

  move(cursor: [number, number]): void {
    if (!this.start) return;
    this.draw(cursor);
  }

  hide(): void {
    this.start = null;
    this.polylines.removeAll();
  }

  /** Show from start point to end point (or just start if no end). */
  private draw(end?: [number, number]): void {
    if (!this.start) return;
    this.polylines.removeAll();

    const startLng = this.start[0];
    const startLat = this.start[1];
    const endLng = end ? end[0] : startLng;
    const endLat = end ? end[1] : startLat;

    this.polylines.add({
      positions: Cesium.Cartesian3.fromDegreesArrayHeights([
        startLng, startLat, 0,
        endLng, endLat, 0,
      ]),
      width: 2,
      material: Cesium.Color.fromCssColorString('#5b7fff')!.withAlpha(0.5),
      clampToGround: true,
    });
  }

  destroy(): void {
    this.viewer.scene.primitives.remove(this.polylines);
  }
}
