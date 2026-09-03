// ═══════════════════════════════════════════════
//  GEO-FIBER core — shared visual identity
//  Node colors are domain+visual; both @geofiber/map and
//  @geofiber/ui consume them (kept in core to avoid a cycle).
//  Ported from fibermap_v3.html COLORS.
// ═══════════════════════════════════════════════
import type { NodeType, PlacemarkType } from './types';

export const NODE_COLORS: Record<NodeType, string> = {
  olt: '#f5a623',
  splitter: '#5b7fff',
  ont: '#22d67a',
  jnc: '#c084fc',
};

/** Placemark marker colors (distinct from node colors). */
export const PLACEMARK_COLORS: Record<PlacemarkType, string> = {
  site: '#f5a623',
  landmark: '#ffd43b',
  reference: '#00e8b4',
  note: '#94a3b8',
};

/** Edge colors (faithful to fibermap_v3.html). */
export const EDGE_COLORS = {
  direct: '#00e8b4',
  snapped: '#7ba7ff',
  path: '#f5a623',
  mst: '#5b7fff',
  pruned: '#1a2840',
  dim: '#1a2840',
};

/** Accent / theme colors used by the UI. */
export const THEME = {
  accent: '#00e8b4',
  teal: '#2f8f85',
};
