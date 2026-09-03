// ═══════════════════════════════════════════════
//  GEO-FIBER map — node markers (MapLibre Marker + HTML)
//  Equivalent of fibermap_v3.html's L.marker/divIcon.
// ═══════════════════════════════════════════════
import maplibre from 'maplibre-gl';
import type { FiberNode } from '@geofiber/core';
import { NODE_COLORS } from '@geofiber/core';

export interface NodeHandlers {
  onNodeClick: (node: FiberNode) => void;
  onNodeContext: (node: FiberNode) => void;
}

/**
 * Renders fiber nodes as colored MapLibre markers.
 * Rebuilt on each change (node counts are small in planning).
 */
export class NodesLayer {
  private map: maplibre.Map;
  private markers = new Map<string, maplibre.Marker>();
  private handlers: NodeHandlers;

  constructor(map: maplibre.Map, handlers: NodeHandlers) {
    this.map = map;
    this.handlers = handlers;
  }

  setNodes(nodes: FiberNode[], selectedId: string | null): void {
    // clear
    this.markers.forEach((m) => m.remove());
    this.markers.clear();

    for (const n of nodes) {
      const el = this.makeEl(n.type, n.id === selectedId);
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handlers.onNodeClick(n);
      });
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.handlers.onNodeContext(n);
      });
      const m = new maplibre.Marker({ element: el, anchor: 'center' })
        .setLngLat([n.lng, n.lat])
        .addTo(this.map);
      this.markers.set(n.id, m);
    }
  }

  private makeEl(type: FiberNode['type'], selected: boolean): HTMLElement {
    const c = NODE_COLORS[type];
    const s = selected ? 16 : 12;
    const el = document.createElement('div');
    el.style.cssText =
      `width:${s}px;height:${s}px;border-radius:50%;background:${c};` +
      `border:2.5px solid ${selected ? '#dce8f5' : '#06090f'};` +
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
