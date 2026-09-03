// ═══════════════════════════════════════════════
//  Id + label helpers (ported from fibermap's counters)
// ═══════════════════════════════════════════════
import type { NodeType } from './types';

let nodeSeq = 0;
let edgeSeq = 0;
let placemarkSeq = 0;

/** Reset the id counters (used on "clear all"). */
export function resetIds(): void {
  nodeSeq = 0;
  edgeSeq = 0;
  placemarkSeq = 0;
}

/** Monotonic node id, e.g. "n12". */
export function nextNodeId(): string {
  return `n${++nodeSeq}`;
}

/** Monotonic edge id, e.g. "e7". */
export function nextEdgeId(): string {
  return `e${++edgeSeq}`;
}

/** Monotonic placemark id, e.g. "pm4". */
export function nextPlacemarkId(): string {
  return `pm${++placemarkSeq}`;
}

/** Human label, e.g. "OLT-3", "ONT-9", "SPL-2", "JNC-5". */
export function makeLabel(type: NodeType, seq: number): string {
  const prefix =
    type === 'jnc' ? 'JNC' : type === 'ont' ? 'ONT' : type === 'splitter' ? 'SPL' : 'OLT';
  return `${prefix}-${seq}`;
}

/** Placemark label, e.g. "PM-4". */
export function makePlacemarkLabel(seq: number): string {
  return `PM-${seq}`;
}

/** Short session id for report headers. */
export function makeSessionId(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}
