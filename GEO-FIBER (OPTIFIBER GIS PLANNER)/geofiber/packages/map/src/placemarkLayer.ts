// ═══════════════════════════════════════════════
//  GEO-FIBER map — placemark annotations (MapLibre Marker + HTML)
//  Standalone point markers (site, landmark, reference, note) that
//  are NOT part of the fiber network graph.
// ═══════════════════════════════════════════════
import maplibre from 'maplibre-gl';
import type { Placemark } from '@geofiber/core';
import { PLACEMARK_COLORS } from '@geofiber/core';

export interface PlacemarkHandlers {
  onPlacemarkClick: (placemark: Placemark) => void;
  onPlacemarkContext: (placemark: Placemark) => void;
}

/**
 * Renders placemark annotations as pin/drop-shaped MapLibre markers.
 * Rebuilt on each change (placemark counts are small in planning).
 */
export class PlacemarkLayer {
  private map: maplibre.Map;
  private markers = new Map<string, maplibre.Marker>();
  private handlers: PlacemarkHandlers;

  constructor(map: maplibre.Map, handlers: PlacemarkHandlers) {
    this.map = map;
    this.handlers = handlers;
  }

  setPlacemarks(placemarks: Placemark[], selectedId: string | null): void {
    // clear
    this.markers.forEach((m) => m.remove());
    this.markers.clear();

    for (const p of placemarks) {
      const el = this.makeEl(p.type, p.id === selectedId);
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handlers.onPlacemarkClick(p);
      });
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.handlers.onPlacemarkContext(p);
      });
      const m = new maplibre.Marker({ element: el, anchor: 'center' })
        .setLngLat([p.lng, p.lat])
        .addTo(this.map);
      this.markers.set(p.id, m);
    }
  }

  private makeEl(type: Placemark['type'], selected: boolean): HTMLElement {
    const c = PLACEMARK_COLORS[type];
    const s = selected ? 20 : 14;
    const el = document.createElement('div');
    el.className = `pm-marker pm-${type}`;
    el.style.cssText =
      `width:${s}px;height:${s}px;background:${c};` +
      `border:2px solid ${selected ? '#dce8f5' : '#06090f'};` +
      `box-shadow:0 0 0 3px ${c}${selected ? '55' : '18'};` +
      `cursor:pointer;transition:all .15s`;
    el.title = type.toUpperCase();
    return el;
  }

  clear(): void {
    this.markers.forEach((m) => m.remove());
    this.markers.clear();
  }
}
