// ═══════════════════════════════════════════════
//  GEO-FIBER map — rubber-band preview while drawing fiber
//  Equivalent of fibermap_v3.html's tempLine (mousemove).
// ═══════════════════════════════════════════════
import maplibre from 'maplibre-gl';

/** Shows a dashed line from a fixed start point to the cursor. */
export class TempLine {
  private map: maplibre.Map;
  private added = false;
  private start: [number, number] | null = null;

  constructor(map: maplibre.Map) {
    this.map = map;
  }

  private ensure(): void {
    if (this.added) return;
    this.map.addSource('temp-line', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
    this.map.addLayer({
      id: 'temp-line-layer',
      type: 'line',
      source: 'temp-line',
      paint: {
        'line-color': '#5b7fff',
        'line-width': 1.5,
        'line-opacity': 0.5,
        'line-dasharray': [5, 4],
      },
    });
    this.added = true;
  }

  show(start: [number, number]): void {
    this.ensure();
    this.start = start;
    this.draw(start);
  }

  move(cursor: [number, number]): void {
    if (!this.start) return;
    this.draw(cursor);
  }

  hide(): void {
    this.start = null;
    const src = this.map.getSource('temp-line') as maplibre.GeoJSONSource | undefined;
    src?.setData({ type: 'FeatureCollection', features: [] });
  }

  private draw(end: [number, number]): void {
    const src = this.map.getSource('temp-line') as maplibre.GeoJSONSource | undefined;
    if (!src || !this.start) return;
    src.setData({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: [this.start, end] },
        },
      ],
    });
  }
}
