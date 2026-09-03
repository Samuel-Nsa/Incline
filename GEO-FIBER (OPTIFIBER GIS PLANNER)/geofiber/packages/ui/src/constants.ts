// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — UI constants (HINTS + tool metadata)
//  Ported from fibermap_v3.html HINTS; tool list drives Toolbar.
// ═══════════════════════════════════════════════
import type { Tool, NodeType, PlacemarkType } from '@geofiber/core';
import type { MeasureMode, MeasureUnit } from './store';

export const HINTS: Record<Tool, string> = {
  select: 'Click a node to select it — then run Shortest Path to any other selected node',
  fiber: 'Click source node → destination node to draw direct fiber',
  snap: 'Click source → destination — cable routes along real roads via OSRM',
  olt: 'Click map to place OLT (Optical Line Terminal)',
  splitter: 'Click map to place fiber splitter (1:8 / 1:16 / 1:32)',
  ont: 'Click map to place ONT at customer premises',
  jnc: 'Click map to place cable junction or splice point',
  del: 'Click any node to delete it and all its connections',
  site: 'Click map to place a site placemark (customer building, equipment shelter)',
  landmark: 'Click map to place a landmark placemark (tower, bridge, notable feature)',
  reference: 'Click map to place a reference placemark (survey point, coordinate marker)',
  note: 'Click map to place a note placemark (general annotation)',
};

export interface ToolMeta {
  tool: Tool;
  label: string;
  dot: string; // css class for the colored dot
}

export const NODE_TOOLS: ToolMeta[] = [
  { tool: 'olt', label: 'OLT', dot: 'd-o' },
  { tool: 'splitter', label: 'Splitter', dot: 'd-sp' },
  { tool: 'ont', label: 'ONT', dot: 'd-n' },
  { tool: 'jnc', label: 'Junction', dot: 'd-j' },
];

export const PLACEMARK_TOOLS: ToolMeta[] = [
  { tool: 'site', label: 'Site', dot: 'd-site' },
  { tool: 'landmark', label: 'Landmark', dot: 'd-land' },
  { tool: 'reference', label: 'Reference', dot: 'd-ref' },
  { tool: 'note', label: 'Note', dot: 'd-note' },
];

export const DRAW_TOOLS: ToolMeta[] = [
  { tool: 'fiber', label: 'Direct', dot: 'd-f' },
  { tool: 'snap', label: 'Road-snap', dot: 'd-r' },
];

export const SELECT_TOOL: ToolMeta = { tool: 'select', label: 'Select', dot: 'd-s' };
export const DELETE_TOOL: ToolMeta = { tool: 'del', label: 'Delete', dot: 'd-d' };

export const NODE_TYPE_LABEL: Record<NodeType, string> = {
  olt: 'OLT',
  splitter: 'Splitter',
  ont: 'ONT',
  jnc: 'Junction',
};

export const PLACEMARK_TYPE_LABEL: Record<PlacemarkType, string> = {
  site: 'Site',
  landmark: 'Landmark',
  reference: 'Reference',
  note: 'Note',
};

/** Measurement mode definitions for the Ruler modal tabs. */
export interface MeasureModeDef {
  id: MeasureMode;
  label: string;
  description: string;
}

export const MEASURE_MODES: MeasureModeDef[] = [
  { id: 'line', label: 'Line', description: 'Click two points to measure straight-line distance.' },
  { id: 'path', label: 'Path', description: 'Click multiple points; segments are connected. Right-click to finish.' },
  { id: 'polygon', label: 'Polygon', description: 'Click to create polygon vertices. Close by clicking the first point.' },
  { id: 'circle', label: 'Circle', description: 'Click center, then a point on the circumference.' },
  { id: '3dpath', label: '3D Path', description: 'Profiled path following terrain elevation along the line.' },
  { id: '3dpolygon', label: '3D Polygon', description: '3D-area measurement with surface area + height profile.' },
];

/** Unit selector options for the Ruler modal. */
export interface MeasureUnitDef {
  id: MeasureUnit;
  label: string;
}

export const MEASURE_UNITS: MeasureUnitDef[] = [
  { id: 'meters', label: 'Meters (m)' },
  { id: 'kilometers', label: 'Kilometers (km)' },
  { id: 'feet', label: 'Feet (ft)' },
  { id: 'miles', label: 'Miles (mi)' },
];

/** Icon symbols available in the Icon & Symbol Selector grid. */
export interface IconSymbol {
  id: string;
  name: string;
  /** Raw SVG markup for inline rendering. */
  svg?: string;
  /** Color token name (e.g. "a1", "g1") used when no explicit color set. */
  color?: string;
  /** If true, treat as a URL image rather than inline SVG. */
  isUrl?: boolean;
  url?: string;
}

export const ICON_SYMBOLS: IconSymbol[] = [
  { id: 'pin', name: 'Pin', svg: '<path fill="currentColor" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 7 12 7s2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>', color: 'a1' },
  { id: 'marker', name: 'Marker', svg: '<circle cx="12" cy="12" r="3" fill="currentColor"/><path fill="none" stroke="currentColor" strokeWidth="2" d="M12 2v4m0 16v4M2 12h4m16 0h4"/>', color: 'g1' },
  { id: 'square', name: 'Square', svg: '<rect x="4" y="4" width="16" height="16" rx="2" fill="currentColor"/>', color: 'e1' },
  { id: 'circle-outline', name: 'Circle', svg: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2"/>', color: 'w1' },
  { id: 'diamond', name: 'Diamond', svg: '<polygon points="12 2 22 12 12 22 2 12" fill="currentColor"/>', color: 'jnc' },
  { id: 'triangle', name: 'Triangle', svg: '<path d="M12 2L22 22H2L12 2z" fill="currentColor"/>', color: 'olt' },
  { id: 'hexagon', name: 'Hexagon', svg: '<path d="M12 2L22 7v10l-10 5-10-5z" fill="currentColor"/>', color: 'spl' },
  { id: 'star', name: 'Star', svg: '<path d="M12 .59l3.66 7.57 8.34 1.4-6.01 5.82 1.42 8.28L12 18.47l-7.41 3.92 1.42-8.28L.5 9.96l8.34-1.4z" fill="currentColor"/>', color: 'a1' },
  { id: 'flag', name: 'Flag', svg: '<path fill="currentColor" d="M4 20V6h2v14H4zm16 0V8h-6l-2-2H9v14h11z"/>', color: 'ont' },
  { id: 'building', name: 'Building', svg: '<path fill="currentColor" d="M4 20V8h2v12H4zm4 0v-6h2v6h-2zm4 0v-8h2v8h-2zm4 0v-4h2v4h-2z"/>', color: 'b3' },
  { id: 'tower', name: 'Tower', svg: '<path fill="currentColor" d="M12 2L4 8v10h2V10l6-4 6 4v8h2V8l-8-6z"/>', color: 'olt' },
  { id: 'server', name: 'Server', svg: '<path fill="currentColor" d="M4 4h16v2H4zm0 4h16v10H4zm4 2h2v2H8v-2zm4 0h2v2h-2zm4 0h2v2h-2z"/>', color: 'spl' },
  { id: 'wifi', name: 'WiFi', svg: '<path fill="none" stroke="currentColor" strokeWidth="2" d="M12 18v4m-6-6a10 10 0 0 1 12 0m-3-3a7 7 0 0 0-6 0M4 18v4m16 0v-4"/>', color: 'a1' },
  { id: 'router', name: 'Router', svg: '<rect x="4" y="6" width="16" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="12" r="2" fill="currentColor"/>', color: 'ont' },
  { id: 'database', name: 'Database', svg: '<ellipse cx="12" cy="10" rx="6" ry="3" fill="none" stroke="currentColor" strokeWidth="2"/><path fill="none" stroke="currentColor" strokeWidth="2" d="M12 13v7m-6-3h12"/>', color: 'g1' },
];
