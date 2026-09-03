// ═══════════════════════════════════════════════
//  GEO-FIBER core — AI assistant (local Ollama)
//  Optimizer (heuristic), GEO-LLM natural-language agent, planning chat.
//  Uses Ollama's OpenAI-compatible endpoint at ${OLLAMA_BASE}/v1/chat/completions.
//  The optimizer and NL agent request structured JSON via `response_format`, so
//  small local models return reliable, parseable JSON instead of free-text we
//  would otherwise have to regex-parse. No API key is required for a local
//  Ollama server. All calls degrade gracefully: callers decide what to show
//  when a call returns null (server down / model missing / malformed output).
// ═══════════════════════════════════════════════
import type { FiberNode, FiberEdge } from './types';
import { buildGraph, totalFiber } from './graph';

const env = (import.meta as unknown as { env?: Record<string, string> }).env;

// Local Ollama server. Override with VITE_OLLAMA_BASE if needed.
const OLLAMA_BASE = env?.VITE_OLLAMA_BASE || 'http://localhost:11434';
// Model pulled into Ollama. Default matches what's installed locally.
const MODEL = env?.VITE_OLLAMA_MODEL || 'phi3.5:latest';
const API = `${OLLAMA_BASE}/v1/chat/completions`;

export function getLLMConfig(): { baseUrl: string; model: string } {
  return { baseUrl: OLLAMA_BASE, model: MODEL };
}

/** Best-effort check that Ollama is reachable and the configured model exists. */
export async function pingOllama(signal?: AbortSignal): Promise<boolean> {
  try {
    const r = await fetch(`${OLLAMA_BASE}/api/tags`, { signal });
    if (!r.ok) return false;
    const d = (await r.json()) as { models?: { name: string }[] };
    return Array.isArray(d.models) && d.models.some((m) => m.name === MODEL);
  } catch {
    return false;
  }
}

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

interface OpenAIResp {
  choices?: { message?: { content?: string } }[];
  error?: { message?: string };
}

/**
 * One chat completion against Ollama. When `schema` is given, `response_format`
 * forces valid JSON matching that schema, so the returned text is always
 * parseable. Returns null on any failure (network, HTTP error, Ollama error).
 */
async function complete(
  system: string,
  messages: ChatMsg[],
  maxTokens: number,
  schema?: object,
  signal?: AbortSignal,
): Promise<string | null> {
  const body: Record<string, unknown> = {
    model: MODEL,
    stream: false,
    max_tokens: maxTokens,
    messages: [{ role: 'system', content: system }, ...messages],
  };
  if (schema) {
    body.response_format = {
      type: 'json_schema',
      json_schema: { name: 'geo_fiber_response', strict: true, schema },
    };
  }
  try {
    const r = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
    if (!r.ok) return null;
    const d = (await r.json()) as OpenAIResp;
    if (d.error) return null;
    return d.choices?.[0]?.message?.content ?? null;
  } catch {
    return null;
  }
}

/** Compact network summary reused by optimizer / chat / NL agent. */
export function buildNetContext(nodes: FiberNode[], edges: FiberEdge[]): string {
  const total = totalFiber(edges);
  const g = buildGraph(nodes, edges);
  let conn = false;
  if (nodes.length > 0) {
    const vis = new Set<string>();
    const q = [nodes[0].id];
    while (q.length) {
      const c = q.shift()!;
      if (vis.has(c)) continue;
      vis.add(c);
      (g[c] || []).forEach(({ to }) => q.push(to));
    }
    conn = vis.size === nodes.length;
  }
  return `Current FTTH network: ${nodes.length} nodes (${nodes.filter((n) => n.type === 'olt').length} OLTs, ${nodes.filter((n) => n.type === 'splitter').length} splitters, ${nodes.filter((n) => n.type === 'ont').length} ONTs, ${nodes.filter((n) => n.type === 'jnc').length} junctions). Edges: ${edges.length} (${edges.filter((e) => e.snapped).length} road-snapped). Total fiber: ${Math.round(total)}m. Connected: ${conn}. Avg degree: ${nodes.length ? ((2 * edges.length) / nodes.length).toFixed(2) : '0'}.`;
}

// ── Optimizer ─────────────────────────────────
const OPTIMIZER_SCHEMA = {
  type: 'object',
  properties: {
    score: { type: 'number', minimum: 0, maximum: 10 },
    insight: { type: 'string' },
  },
  required: ['score', 'insight'],
  additionalProperties: false,
};

const OPTIMIZER_SYSTEM =
  'You are an FTTH network optimization AI. Given a network state, respond ONLY with JSON matching the schema: a heuristic score from 0.0 to 10.0 (number) and a one-sentence insight (max 25 words, string). Output nothing but the JSON object.';

export interface OptimizerResult {
  score: string;
  insight: string;
}

/** Heuristic optimizer — returns a 0–10 score + one-line insight. */
export async function runOptimizer(
  nodes: FiberNode[],
  edges: FiberEdge[],
  signal?: AbortSignal,
): Promise<OptimizerResult | null> {
  const ctx = `FTTH network. ${buildNetContext(nodes, edges)}`;
  const txt = await complete(
    OPTIMIZER_SYSTEM,
    [{ role: 'user', content: ctx }],
    180,
    OPTIMIZER_SCHEMA,
    signal,
  );
  if (!txt) return null;
  try {
    const j = JSON.parse(txt) as { score: number; insight: string };
    const score = typeof j.score === 'number' ? j.score : parseFloat(String(j.score));
    if (!isFinite(score)) return null;
    return {
      score: Math.max(0, Math.min(10, score)).toFixed(1),
      insight:
        j.insight?.trim() ||
        'Topology analyzed. Consider adding more ONTs to improve coverage density.',
    };
  } catch {
    return null;
  }
}

// ── Natural-language agent ────────────────────
export type NlAction =
  | { action: 'fetch_osm'; type: 'roads' | 'buildings' | 'poles' }
  | { action: 'run_algorithm'; algo: 'dijkstra' | 'mst' | 'steiner' | 'analysis' }
  | { action: 'validate' }
  | { action: 'optimize' }
  | { action: 'clear_paths' }
  | { action: 'info'; message: string };

const NL_SCHEMA = {
  type: 'object',
  properties: {
    status: { type: 'string' },
    action: {
      type: ['object', 'null'],
      properties: {
        action: {
          type: 'string',
          enum: ['fetch_osm', 'run_algorithm', 'validate', 'optimize', 'clear_paths', 'info'],
        },
        type: { type: 'string', enum: ['roads', 'buildings', 'poles'] },
        algo: { type: 'string', enum: ['dijkstra', 'mst', 'steiner', 'analysis'] },
        message: { type: 'string' },
      },
      required: ['action'],
    },
  },
  required: ['status', 'action'],
  additionalProperties: false,
};

const NL_SYSTEM = `You are a GEO-LLM agent for an FTTH GIS planning tool. The user issues natural language commands. Respond ONLY with JSON matching the schema: a "status" one-line message (string) and an "action" object (or null if no action applies).

Action shapes (include only the fields for the chosen action):
- {"action":"fetch_osm","type":"roads|buildings|poles"}
- {"action":"run_algorithm","algo":"dijkstra|mst|steiner|analysis"}
- {"action":"validate"}
- {"action":"optimize"}
- {"action":"clear_paths"}
- {"action":"info","message":"...your analysis text..."}`;

export interface NlResult {
  status: string;
  action: NlAction | null;
}

/** Natural-language command → parsed status + action. */
export async function nlQuery(
  query: string,
  nodes: FiberNode[],
  edges: FiberEdge[],
  signal?: AbortSignal,
): Promise<NlResult | null> {
  const sys = `${NL_SYSTEM}\n\n${buildNetContext(nodes, edges)}`;
  const txt = await complete(sys, [{ role: 'user', content: query }], 400, NL_SCHEMA, signal);
  if (!txt) return null;
  try {
    const j = JSON.parse(txt) as { status: string; action: NlAction | null };
    return {
      status: j.status?.trim() || 'Query processed.',
      action: j.action ?? null,
    };
  } catch {
    return null;
  }
}

// ── Planning chat ─────────────────────────────
const CHAT_SYSTEM =
  'You are an expert FTTH network planning AI inside GEO-FIBER GIS platform. Help design PON networks, optimize topology, calculate optical budgets (GPON ITU-T G.984, 28dB max), estimate costs in Nigerian Naira, advise on splitter ratios and cascade design. Be concise and technical.';

/** Planning chat — returns the assistant's reply text. */
export async function chatReply(
  history: ChatMsg[],
  nodes: FiberNode[],
  edges: FiberEdge[],
  signal?: AbortSignal,
): Promise<string | null> {
  const sys = `${CHAT_SYSTEM} Current: ${buildNetContext(nodes, edges)}`;
  return complete(sys, history, 1000, undefined, signal);
}
