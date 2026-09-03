// ═══════════════════════════════════════════════
//  GEO-FIBER core — domain types
//  Pure data model for the fiber-network planner.
//  Ported from fibermap_v3.html; no DOM / map imports here.
// ═══════════════════════════════════════════════

export type NodeType = 'olt' | 'splitter' | 'ont' | 'jnc';

export const NODE_TYPES: NodeType[] = ['olt', 'splitter', 'ont', 'jnc'];

/** A standalone point annotation (not part of the fiber graph). */
export type PlacemarkType = 'site' | 'landmark' | 'reference' | 'note';

export const PLACEMARK_TYPES: PlacemarkType[] = ['site', 'landmark', 'reference', 'note'];

/** Optical splitter fan-out ratios ([1:N]). */
export type SplitterRatio = '1:4' | '1:8' | '1:16' | '1:32';

export const SPLITTER_RATIOS: SplitterRatio[] = ['1:4', '1:8', '1:16', '1:32'];

/** A placed network element. */
export interface FiberNode {
  id: string;
  label: string;
  type: NodeType;
  lat: number;
  lng: number;
  /** Only meaningful when type === 'splitter'. */
  splitterRatio: SplitterRatio;
}

/** A fiber span between two nodes. */
export interface FiberEdge {
  id: string;
  a: string; // node id
  b: string; // node id
  /** length in metres (great-circle or routed distance). */
  w: number;
  /** true when the geometry was snapped to roads via OSRM. */
  snapped: boolean;
  /** [lng,lat] path when snapped; omitted for direct edges. */
  coords?: [number, number][];
}

/** A standalone map annotation (site, landmark, reference, note). */
export interface Placemark {
  id: string;
  label: string;
  type: PlacemarkType;
  lat: number;
  lng: number;
}

/** Which interactive tool is active. */
export type Tool =
  | 'select'
  | 'fiber'
  | 'snap'
  | 'olt'
  | 'splitter'
  | 'ont'
  | 'jnc'
  | 'del'
  | 'site'
  | 'landmark'
  | 'reference'
  | 'note';

/** Toggle state for the OSM context layers. */
export interface OsmToggles {
  roads: boolean;
  buildings: boolean;
  poles: boolean;
  duct: boolean;
}

export const DEFAULT_OSM_TOGGLES: OsmToggles = {
  roads: true,
  buildings: true,
  poles: false,
  duct: false,
};

/** The whole editable network state. */
export interface NetworkState {
  nodes: FiberNode[];
  edges: FiberEdge[];
  placemarks: Placemark[];
  tool: Tool;
  osmOn: OsmToggles;
  sessionId: string;
}

/** Optical-loss breakdown in dB. */
export interface LossBudget {
  fiber: string;
  conn: string;
  splice: string;
  total: string;
}

/** Result of a shortest-path (Dijkstra) run. */
export interface DijkstraResult {
  path: string[]; // node ids, source → destination
  dist: number; // metres
}

/** One row in the validation report. */
export interface ValidationIssue {
  t: 'err' | 'warn' | 'ok';
  icon: string;
  message: string; // may contain <strong>
}

/** Summary metrics for analysis / reports. */
export interface NetworkSummary {
  nodes: number;
  edges: number;
  totalFiberM: number;
  connected: boolean;
  avgDegree: string;
  hub: string;
  olts: number;
  spls: number;
  onts: number;
  jncs: number;
  snapped: number;
}
