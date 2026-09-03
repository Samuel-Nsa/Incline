// ═══════════════════════════════════════════════
//  GEO-FIBER core — analysis, validation, constraints
//  Ported from fibermap_v3.html runAnalysis / runValidation /
//  updateConstraints; pure functions over NetworkState.
// ═══════════════════════════════════════════════
import type {
  FiberNode,
  FiberEdge,
  NetworkSummary,
  ValidationIssue,
} from './types';
import { buildGraph, dijkstra, totalFiber, calcLoss } from './graph';

/** Are all nodes reachable from node[0]? */
export function isConnected(nodes: FiberNode[], edges: FiberEdge[]): boolean {
  if (nodes.length === 0) return true;
  const g = buildGraph(nodes, edges);
  const vis = new Set<string>();
  const q = [nodes[0].id];
  while (q.length) {
    const c = q.shift()!;
    if (vis.has(c)) continue;
    vis.add(c);
    (g[c] || []).forEach(({ to }) => q.push(to));
  }
  return vis.size === nodes.length;
}

/** Aggregate metrics shown in the analysis panel / report. */
export function summarize(nodes: FiberNode[], edges: FiberEdge[]): NetworkSummary {
  const g = buildGraph(nodes, edges);
  const degs = nodes.map((n) => ({ label: n.label, d: (g[n.id] || []).length }));
  const hub = degs.length
    ? degs.reduce((m, d) => (d.d > m.d ? d : m), degs[0])
    : null;
  return {
    nodes: nodes.length,
    edges: edges.length,
    totalFiberM: Math.round(totalFiber(edges)),
    connected: isConnected(nodes, edges),
    avgDegree: nodes.length ? ((2 * edges.length) / nodes.length).toFixed(2) : '0',
    hub: hub?.label ?? '—',
    olts: nodes.filter((n) => n.type === 'olt').length,
    spls: nodes.filter((n) => n.type === 'splitter').length,
    onts: nodes.filter((n) => n.type === 'ont').length,
    jncs: nodes.filter((n) => n.type === 'jnc').length,
    snapped: edges.filter((e) => e.snapped).length,
  };
}

const SPLITTER_LOSS_DB = 13.5;
const GPON_MAX_DB = 28;

/** Validate the network; returns ordered issues (err > warn > ok). */
export function validate(nodes: FiberNode[], edges: FiberEdge[]): ValidationIssue[] {
  const g = buildGraph(nodes, edges);
  const issues: ValidationIssue[] = [];

  // Orphan nodes
  nodes.forEach((n) => {
    if ((g[n.id] || []).length === 0)
      issues.push({
        t: 'err',
        icon: '⚠',
        message: `<strong>${n.label}</strong> — orphan node, no connections`,
      });
  });

  // Missing OLT
  if (nodes.filter((n) => n.type === 'olt').length === 0)
    issues.push({
      t: 'warn',
      icon: '📡',
      message: 'No OLT placed — every PON needs at least one OLT',
    });

  // Splitter overload / underuse
  nodes
    .filter((n) => n.type === 'splitter')
    .forEach((sp) => {
      const c = edges.filter((e) => e.a === sp.id || e.b === sp.id).length;
      const max = parseInt(sp.splitterRatio.split(':')[1] || '8', 10);
      if (c > max)
        issues.push({
          t: 'err',
          icon: '🔴',
          message: `<strong>${sp.label}</strong> overloaded: ${c} connections > ${sp.splitterRatio}`,
        });
      else if (c < 2)
        issues.push({
          t: 'warn',
          icon: '⚡',
          message: `<strong>${sp.label}</strong> underutilised (${c} connections)`,
        });
    });

  // Connectivity
  if (nodes.length > 1) {
    if (isConnected(nodes, edges))
      issues.push({ t: 'ok', icon: '✅', message: 'All nodes connected' });
    else
      issues.push({
        t: 'err',
        icon: '🔗',
        message: `${nodes.length - countReachable(nodes, edges)} disconnected nodes found`,
      });
  }

  // Long spans
  edges.forEach((e) => {
    if (e.w > 2000) {
      const a = nodes.find((n) => n.id === e.a);
      const b = nodes.find((n) => n.id === e.b);
      issues.push({
        t: 'warn',
        icon: '📏',
        message: `Long span: <strong>${a?.label ?? '?'}↔${b?.label ?? '?'}</strong> ${Math.round(e.w)}m`,
      });
    }
  });

  // Optical budget per OLT→ONT
  nodes
    .filter((n) => n.type === 'olt')
    .forEach((olt) => {
      nodes
        .filter((n) => n.type === 'ont')
        .forEach((ont) => {
          const r = dijkstra(g, olt.id, ont.id, nodes.map((n) => n.id));
          if (r) {
            const loss = calcLoss(r.dist);
            const splLoss = r.path.filter(
              (id) => nodes.find((n) => n.id === id)?.type === 'splitter',
            ).length * SPLITTER_LOSS_DB;
            const tot = parseFloat(loss.total) + splLoss;
            if (tot > GPON_MAX_DB)
              issues.push({
                t: 'err',
                icon: '💡',
                message: `Budget exceeded: <strong>${olt.label}→${ont.label}</strong> = ${tot.toFixed(1)}dB > ${GPON_MAX_DB}dB`,
              });
          }
        });
    });

  if (nodes.filter((n) => n.type === 'ont').length > 0)
    issues.push({
      t: 'ok',
      icon: '✅',
      message: `${nodes.filter((n) => n.type === 'ont').length} ONTs placed`,
    });

  return issues;
}

function countReachable(nodes: FiberNode[], edges: FiberEdge[]): number {
  if (nodes.length === 0) return 0;
  const g = buildGraph(nodes, edges);
  const vis = new Set<string>();
  const q = [nodes[0].id];
  while (q.length) {
    const c = q.shift()!;
    if (vis.has(c)) continue;
    vis.add(c);
    (g[c] || []).forEach(({ to }) => q.push(to));
  }
  return vis.size;
}

/** Constraint bar percentages (0–100) for the side meters. */
export function constraintBars(
  nodes: FiberNode[],
  edges: FiberEdge[],
  heuristicScore: number,
): { fiber: number; budget: number; latency: number } {
  const fiber = Math.min(100, nodes.filter((n) => n.type === 'ont').length * 6 + edges.length * 4);
  const budget = Math.min(100, heuristicScore * 10);
  const latency = Math.min(
    100,
    nodes.length > 0 ? Math.max(60, 100 - totalFiber(edges) / 200) : 0,
  );
  return {
    fiber: Math.round(fiber),
    budget: Math.round(budget),
    latency: Math.round(latency),
  };
}
