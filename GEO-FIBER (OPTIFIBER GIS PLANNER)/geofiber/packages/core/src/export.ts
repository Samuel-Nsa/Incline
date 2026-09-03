// ═══════════════════════════════════════════════
//  GEO-FIBER core — export (GeoJSON / CSV / report)
//  Ported from fibermap_v3.html exportGeoJSON / exportCSV /
//  exportReport / dl. Pure builders + a browser download helper.
// ═══════════════════════════════════════════════
import type { FiberNode, FiberEdge, Placemark } from './types';
import { buildGraph, totalFiber } from './graph';

interface FeatureCollection {
  type: 'FeatureCollection';
  features: unknown[];
}

/** Build a GeoJSON FeatureCollection of nodes (points) + edges (lines) + placemarks (points). */
export function toGeoJSON(
  nodes: FiberNode[],
  edges: FiberEdge[],
  placemarks: Placemark[] = [],
): FeatureCollection {
  const feats: unknown[] = nodes.map((n) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [n.lng, n.lat] },
    properties: { id: n.id, label: n.label, type: n.type },
  }));
  edges.forEach((e) => {
    const a = nodes.find((n) => n.id === e.a);
    const b = nodes.find((n) => n.id === e.b);
    const coords = e.snapped && e.coords ? e.coords : a && b ? [[a.lng, a.lat], [b.lng, b.lat]] : [];
    feats.push({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: coords },
      properties: {
        id: e.id,
        from_node: e.a,
        to_node: e.b,
        length_m: Math.round(e.w),
        road_snapped: e.snapped || false,
      },
    });
  });
  placemarks.forEach((p) => {
    feats.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
      properties: { id: p.id, label: p.label, type: `placemark-${p.type}` },
    });
  });
  return { type: 'FeatureCollection', features: feats };
}

/** Build the nodes + placemarks CSV (id,label,type,lat,lng,connections). */
export function toCSV(nodes: FiberNode[], edges: FiberEdge[], placemarks: Placemark[] = []): string {
  const g = buildGraph(nodes, edges);
  let csv = 'id,label,type,lat,lng,connections\n';
  nodes.forEach(
    (n) =>
      (csv += `${n.id},${n.label},${n.type},${n.lat.toFixed(6)},${n.lng.toFixed(6)},${(g[n.id] || []).length}\n`),
  );
  placemarks.forEach((p) => {
    csv += `${p.id},${p.label},placemark-${p.type},${p.lat.toFixed(6)},${p.lng.toFixed(6)},0\n`;
  });
  return csv;
}

/** ₦ cost model (faithful to fibermap_v3.html). */
export function costEstimate(totalM: number, nonOntNodes: number): {
  fiber: number;
  labour: number;
  equipment: number;
  total: number;
} {
  const fiber = totalM * 900;
  const labour = totalM * 400;
  const equipment = nonOntNodes * 150000;
  return { fiber, labour, equipment, total: fiber + labour + equipment };
}

/** Plain-text design report (boxed ASCII, ₦ cost, node + span + placemark lists). */
export function reportText(
  nodes: FiberNode[],
  edges: FiberEdge[],
  sessionId: string,
  placemarks: Placemark[] = [],
): string {
  const total = Math.round(totalFiber(edges));
  const conn = isFullyConnected(nodes, edges);
  const c = costEstimate(total, nodes.filter((n) => n.type !== 'ont').length);
  const naira = (v: number) => '₦' + Math.round(v).toLocaleString();
  const km = (m: number) => (m >= 1000 ? (m / 1000).toFixed(2) + 'km' : Math.round(m) + 'm');

  const lines = [
    '╔═══════════════════════════════════════════╗',
    '║   GEO-FIBER v1.0 — OptiFiber Network Report  ║',
    `║   Generated: ${new Date().toLocaleString().padEnd(30)} ║`,
    `║   Session: ${sessionId.padEnd(32)} ║`,
    '╚═══════════════════════════════════════════════╝',
    '',
    '── NETWORK SUMMARY ─────────────────────────',
    `Nodes total    : ${nodes.length}`,
    `  ├─ OLTs      : ${nodes.filter((n) => n.type === 'olt').length}`,
    `  ├─ Splitters : ${nodes.filter((n) => n.type === 'splitter').length}`,
    `  ├─ ONTs      : ${nodes.filter((n) => n.type === 'ont').length}`,
    `  └─ Junctions : ${nodes.filter((n) => n.type === 'jnc').length}`,
    `Edges total    : ${edges.length}`,
    `  ├─ Direct    : ${edges.filter((e) => !e.snapped).length}`,
    `  └─ Road-snap : ${edges.filter((e) => e.snapped).length}`,
    `Total fiber    : ${km(total)}`,
    `Connected      : ${conn ? 'YES — fully connected' : 'NO — isolated nodes present'}`,
    `Avg node degree: ${nodes.length ? ((2 * edges.length) / nodes.length).toFixed(2) : '0'}`,
    '',
    '── COST ESTIMATE ───────────────────────────',
    `Fiber material : ${naira(c.fiber)} (₦900/m)`,
    `Labour         : ${naira(c.labour)} (₦400/m)`,
    `Equipment      : ${naira(c.equipment)}`,
    `Total estimate : ${naira(c.total)}`,
    '',
    '── NODE LIST ───────────────────────────────',
    ...nodes.map((n) => `${n.label.padEnd(14)} ${n.type.padEnd(10)} ${n.lat.toFixed(5)}, ${n.lng.toFixed(5)}`),
    '',
    '── FIBER SPANS ─────────────────────────────',
    ...edges.map((e) => {
      const a = nodes.find((n) => n.id === e.a);
      const b = nodes.find((n) => n.id === e.b);
      return `${(a?.label || '?').padEnd(10)} ↔ ${(b?.label || '?').padEnd(10)} ${Math.round(e.w).toString().padStart(6)}m ${e.snapped ? '[road-snapped]' : '[direct]'}`;
    }),
    '',
    '── PLACEMARK LIST ─────────────────────────',
    ...placemarks.map((p) => `${p.label.padEnd(14)} placemark-${p.type.padEnd(10)} ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`),
  ];
  return lines.join('\n');
}

function isFullyConnected(nodes: FiberNode[], edges: FiberEdge[]): boolean {
  if (nodes.length === 0) return true;
  const g = buildGraph(nodes, edges);
  const vis = new Set<string>();
  const q = [nodes[0].id];
  while (q.length) {
    const cur = q.shift()!;
    if (vis.has(cur)) continue;
    vis.add(cur);
    (g[cur] || []).forEach(({ to }) => q.push(to));
  }
  return vis.size === nodes.length;
}

/** Trigger a browser download of text content. */
export function download(filename: string, content: string, type: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export const EXPORT_NAMES = {
  geojson: 'geofibernet.geojson',
  kml: 'geofibernet.kml',
  kmz: 'geofibernet.kmz',
  csv: 'geofibernet_nodes.csv',
  report: 'geofibernet_report.txt',
};
