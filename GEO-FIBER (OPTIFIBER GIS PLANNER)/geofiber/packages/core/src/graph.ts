// ═══════════════════════════════════════════════
//  GEO-FIBER core — graph algorithms
//  Ported verbatim from fibermap_v3.html, made pure.
// ═══════════════════════════════════════════════
import type { FiberNode, FiberEdge, DijkstraResult } from './types';

/** Great-circle distance in metres (haversine). */
export function haversine(
  la1: number,
  lo1: number,
  la2: number,
  lo2: number,
): number {
  const R = 6371e3;
  const f1 = (la1 * Math.PI) / 180;
  const f2 = (la2 * Math.PI) / 180;
  const df = ((la2 - la1) * Math.PI) / 180;
  const dl = ((lo2 - lo1) * Math.PI) / 180;
  const a =
    Math.sin(df / 2) ** 2 +
    Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface Adj {
  to: string;
  w: number;
  eid: string;
}
export type Graph = Record<string, Adj[]>;

/** Build an adjacency list from the node/edge lists. */
export function buildGraph(nodes: FiberNode[], edges: FiberEdge[]): Graph {
  const g: Graph = {};
  nodes.forEach((n) => (g[n.id] = []));
  edges.forEach((e) => {
    g[e.a].push({ to: e.b, w: e.w, eid: e.id });
    g[e.b].push({ to: e.a, w: e.w, eid: e.id });
  });
  return g;
}

/** Dijkstra shortest path between two node ids. */
export function dijkstra(
  g: Graph,
  src: string,
  dst: string,
  nodeIds: string[],
): DijkstraResult | null {
  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const seen = new Set<string>();
  nodeIds.forEach((id) => (dist[id] = Infinity));
  dist[src] = 0;
  const pq: { id: string; d: number }[] = [{ id: src, d: 0 }];
  while (pq.length) {
    pq.sort((a, b) => a.d - b.d);
    const { id } = pq.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    if (id === dst) break;
    for (const { to, w } of g[id] || []) {
      const nd = dist[id] + w;
      if (nd < dist[to]) {
        dist[to] = nd;
        prev[to] = id;
        pq.push({ id: to, d: nd });
      }
    }
  }
  if (dist[dst] === Infinity) return null;
  const path: string[] = [];
  let cur: string | null = dst;
  while (cur) {
    path.unshift(cur);
    cur = prev[cur] ?? null;
  }
  return { path, dist: dist[dst] };
}

/** Kruskal minimum-spanning-tree over the current edges. */
export function kruskal(nodes: FiberNode[], edges: FiberEdge[]): FiberEdge[] {
  const sorted = [...edges].sort((a, b) => a.w - b.w);
  const par: Record<string, string> = {};
  const rnk: Record<string, number> = {};
  nodes.forEach((n) => {
    par[n.id] = n.id;
    rnk[n.id] = 0;
  });
  const find = (x: string): string => {
    if (par[x] !== x) par[x] = find(par[x]);
    return par[x];
  };
  const union = (x: string, y: string): boolean => {
    const rx = find(x);
    const ry = find(y);
    if (rx === ry) return false;
    if (rnk[rx] < rnk[ry]) par[rx] = ry;
    else if (rnk[rx] > rnk[ry]) par[ry] = rx;
    else {
      par[ry] = rx;
      rnk[rx]++;
    }
    return true;
  };
  const mst: FiberEdge[] = [];
  for (const e of sorted) if (union(e.a, e.b)) mst.push(e);
  return mst;
}

/** Optical-loss budget in dB for a path of `distM` metres. */
export function calcLoss(distM: number): {
  fiber: string;
  conn: string;
  splice: string;
  total: string;
} {
  const fiber = (distM / 1000) * 0.35;
  const conn = 2 * 0.5;
  const splice = Math.floor(distM / 500) * 0.1;
  return {
    fiber: fiber.toFixed(2),
    conn: conn.toFixed(2),
    splice: splice.toFixed(2),
    total: (fiber + conn + splice).toFixed(2),
  };
}

/** Total fiber length (metres) across all edges. */
export function totalFiber(edges: FiberEdge[]): number {
  return edges.reduce((s, e) => s + e.w, 0);
}
