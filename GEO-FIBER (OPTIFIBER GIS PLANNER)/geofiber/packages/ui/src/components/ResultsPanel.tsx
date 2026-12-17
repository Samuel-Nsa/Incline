// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Right Panel
//  AI insight + metrics + constraint bars + tabs
//  (Results / Validate / Node / Chat). Modern, professional design.
// ════════════════════════════════════════════════════════════════════════════
import { usePlanner, type PlannerActions, type ResultTab, type ResultView } from '../store';
import { costEstimate } from '@geofiber/core';
import { NodePopup } from './NodePopup';
import { PlacemarkPopup } from './PlacemarkPopup';
import { CHAT_MSGS } from './ChatPanel';

function Metric({ val, lbl, cls, icon, trend }: {
  val: string;
  lbl: string;
  cls?: string;
  icon?: React.ReactNode;
  trend?: { value: string; positive: boolean };
}) {
  return (
    <div className="mcard">
      <div className="mcard-header">
        <span className="mlbl">{lbl}</span>
        {icon && <span className="mcard-icon" aria-hidden="true">{icon}</span>}
      </div>
      <div className={`mval${cls ? ' ' + cls : ''}`}>{val}</div>
      {trend && (
        <div className={`mtrend${trend.positive ? ' positive' : ' negative'}`}>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {trend.positive ? <polyline points="23 6 13 16 3 6" /> : <polyline points="1 18 11 8 21 18" />}
          </svg>
          <span>{trend.value}</span>
        </div>
      )}
    </div>
  );
}

function Constraint({ name, pct, cls, icon }: {
  name: string;
  pct: number;
  cls: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="cbar-wrap">
      <div className="cbar-head">
        <div className="cbar-info">
          {icon && <span className="cbar-icon" aria-hidden="true">{icon}</span>}
          <span className="cbar-name">{name}</span>
        </div>
        <span className="cbar-pct">{pct}%</span>
      </div>
      <div className="cbar-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={name}>
        <div className={`cbar-fill ${cls}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Row({ l, v, vc, trend }: {
  l: string;
  v: unknown;
  vc?: string;
  trend?: { value: string; positive: boolean };
}) {
  return (
    <div className="rrow">
      <span>{l}</span>
      <div className="rval-wrap">
        <span className="rval" style={vc ? { color: vc } : undefined}>
          {String(v)}
        </span>
        {trend && (
          <span className={`rtrend${trend.positive ? ' positive' : ' negative'}`}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {trend.positive ? <polyline points="23 6 13 16 3 6" /> : <polyline points="1 18 11 8 21 18" />}
            </svg>
            {trend.value}
          </span>
        )}
      </div>
    </div>
  );
}

function ResultsTab({ result }: { result: ResultView }) {
  const d = result.data as Record<string, unknown>;

  if (result.type === 'dijkstra') {
    const loss = d.loss as { fiber: string; conn: string; splice: string; total: string };
    const totalLoss = parseFloat(loss.total);
    return (
      <>
        <div className="rcard">
          <div className="rctitle">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12a9 9 0 0 1-9 9c-2.52 0-4.93-1-6.74-2.74L3 8V3h18v9" />
              <path d="M15 3v9" />
              <path d="M12 12v9" />
            </svg>
            Shortest Path — Dijkstra
          </div>
          <Row l="Source" v={d.from as string} />
          <Row l="Destination" v={d.to as string} />
          <Row l="Distance" v={`${d.dist as number}m`} />
          <Row l="Hops" v={d.hops as number} />
          <Row l="Latency est." v={`${((d.dist as number) / 200000 * 1000).toFixed(3)}ms`} />
        </div>
        <div className="rcard">
          <div className="rctitle">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="16" />
            </svg>
            Optical Loss Budget
          </div>
          <Row l="Fiber loss" v={`${loss.fiber} dB`} />
          <Row l="Connector" v={`${loss.conn} dB`} />
          <Row l="Splice" v={`${loss.splice} dB`} />
          <Row l="Total" v={`${loss.total} dB`} vc={totalLoss < 20 ? 'var(--color-g1)' : totalLoss < 28 ? 'var(--color-w1)' : 'var(--color-e1)'} />
          <Row l="GPON max" v="28 dB" />
        </div>
        <div className="rcard">
          <div className="rctitle">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 21l-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z" />
            </svg>
            Route
          </div>
          {(d.path as string[]).map((n, i) => (
            <div className="rpath" key={i}>
              <span style={{
                color: i === 0 ? 'var(--color-olt)' :
                     i === (d.path as string[]).length - 1 ? 'var(--color-ont)' :
                     'var(--color-t3)'
              }}>
                {i === 0 ? '◉' : i === (d.path as string[]).length - 1 ? '◎' : '○'}
              </span>{' '}
              {n}
            </div>
          ))}
        </div>
      </>
    );
  }

  if (result.type === 'mst') {
    const c = costEstimate(d.total as number, 0);
    return (
      <>
        <div className="rcard">
          <div className="rctitle">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
            Min Spanning Tree — Kruskal
          </div>
          <Row l="MST edges" v={d.edges as number} />
          <Row l="Total fiber" v={`${(d.total as number) >= 1000 ? ((d.total as number) / 1000).toFixed(2) + 'km' : `${d.total as number}m`}`} />
          <Row l="Pruned" v={`${d.pruned as number} edges`} />
        </div>
        <div className="rcard">
          <div className="rctitle">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
            Cost Estimate
          </div>
          <Row l="Fiber (₦900/m)" v={`₦${c.fiber.toLocaleString()}`} />
          <Row l="Labour (₦400/m)" v={`₦${c.labour.toLocaleString()}`} />
          <Row l="Total" v={`₦${c.total.toLocaleString()}`} vc="var(--color-g1)" />
        </div>
      </>
    );
  }

  // analysis
  return (
    <div className="rcard">
      <div className="rctitle">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="16" />
        </svg>
        Network Analysis
      </div>
      <Row l="Nodes" v={d.nodes as number} />
      <Row l="Edges" v={d.edges as number} />
      <Row l="Total fiber" v={`${(d.totalFiberM as number) >= 1000 ? ((d.totalFiberM as number) / 1000).toFixed(2) + 'km' : `${d.totalFiberM as number}m`}`} />
      <Row l="Connected" v={d.connected ? 'YES' : 'NO'} vc={d.connected ? 'var(--color-g1)' : 'var(--color-e1)'} />
      <Row l="Avg degree" v={d.avgDegree as string} />
      <Row l="Hub" v={d.hub as string} />
      <Row l="OLTs" v={d.olts as number} />
      <Row l="Splitters" v={d.spls as number} />
      <Row l="ONTs" v={d.onts as number} />
      <Row l="Junctions" v={d.jncs as number} />
      <Row l="Road-snapped" v={d.snapped as number} />
    </div>
  );
}

export function ResultsPanel({ actions }: { actions: PlannerActions }) {
  const { summary, constraints, heuristic } = usePlanner();
  const total = summary.totalFiberM;
  const cost = costEstimate(total, summary.nodes - summary.onts);

  const tabs: { id: ResultTab; label: string; icon: React.ReactNode; count?: number }[] = [
    {
      id: 'results',
      label: 'Results',
      icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="16" /></svg>
    },
    {
      id: 'validate',
      label: 'Validate',
      icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>,
      count: actions.issues.length > 0 ? actions.issues.length : undefined
    },
    {
      id: 'node',
      label: 'Node',
      icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
    },
    {
      id: 'placemark',
      label: 'Placemark',
      icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
    },
    {
      id: 'chat',
      label: 'AI',
      icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 8V4H8" /><rect x="8" y="14" width="16" height="6" rx="2" /><path d="M12 18h.01" /></svg>
    },
  ];

  return (
    <aside className="pr" role="complementary" aria-label="Results and analysis">
      {/* Panel Resizer */}
      <div className="panel-resizer panel-resizer-right" role="separator" aria-label="Resize right panel" tabIndex={0} />

      {/* AI Insight */}
      <div className="insight-head">
        <div className="insight-title-row">
          <div className="insight-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 8V4H8" />
              <rect x="8" y="14" width="16" height="6" rx="2" />
              <path d="M12 18h.01" />
            </svg>
            AI Insight
          </div>
          <div className="heur-badge">Heuristic {heuristic.toFixed(1)}</div>
        </div>
        <div className="insight-txt">
          <em>{actions.insight || 'Place an OLT to begin topology design. Start near the population centroid for optimal splitter cascades.'}</em>
        </div>
        <button
          className="rerun-btn"
          onClick={actions.onRerun}
          disabled={!actions.aiAvailable}
          title={actions.aiAvailable ? '' : 'Ollama not reachable — start `ollama serve`'}
          type="button"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
          Re-run AI Optimizer
        </button>
        {!actions.aiAvailable && (
          <div className="ai-unavailable">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
            AI unavailable — Ollama not reachable
          </div>
        )}
      </div>

      {/* Network Health */}
      <div className="rsec">
        <div className="rsec-title">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
          </svg>
          Network Health
        </div>
        <div className="metrics-grid">
          <Metric
            val={String(summary.nodes)}
            lbl="Nodes"
            icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>}
          />
          <Metric
            val={String(summary.edges)}
            lbl="Edges"
            icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>}
          />
          <Metric
            val={total >= 1000 ? (total / 1000).toFixed(2) + 'km' : `${total}m`}
            lbl="Fiber"
            cls="green"
            icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>}
          />
          <Metric
            val={`₦${Math.round(cost.total).toLocaleString()}`}
            lbl="Est. Cost"
            cls="accent"
            icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>}
          />
        </div>
      </div>

      {/* Constraints */}
      <div className="rsec">
        <div className="rsec-title">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          Constraints
        </div>
        <Constraint
          name="Fiber Density"
          pct={constraints.fiber}
          cls="c-blue"
          icon={<span style={{color: 'var(--color-a1)'}}>◆</span>}
        />
        <Constraint
          name="Budget"
          pct={constraints.budget}
          cls="c-green"
          icon={<span style={{color: 'var(--color-g1)'}}>◆</span>}
        />
        <Constraint
          name="Latency Margin"
          pct={constraints.latency}
          cls="c-warn"
          icon={<span style={{color: 'var(--color-w1)'}}>◆</span>}
        />
      </div>

      {/* Results Tabs */}
      <div className="rtabs" role="tablist" aria-label="Result panels">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`rtab${actions.tab === t.id ? ' on' : ''}`}
            onClick={() => actions.setTab(t.id)}
            role="tab"
            aria-selected={actions.tab === t.id}
            aria-controls={`${t.id}-panel`}
            id={`${t.id}-tab`}
            type="button"
          >
            <span className="rtab-icon" aria-hidden="true">{t.icon}</span>
            <span className="rtab-label">{t.label}</span>
            {t.count !== undefined && t.count > 0 && (
              <span className="rtab-count">{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className={`rtab-content${actions.tab === 'results' ? ' show' : ''}`} role="tabpanel" id="results-panel" aria-labelledby="results-tab">
        {actions.result ? (
          <ResultsTab result={actions.result} />
        ) : (
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="16" />
            </svg>
            <p>Run Dijkstra, MST, or Analysis to see results</p>
          </div>
        )}
      </div>

      <div className={`rtab-content${actions.tab === 'validate' ? ' show' : ''}`} role="tabpanel" id="validate-panel" aria-labelledby="validate-tab">
        {actions.issues.length === 0 ? (
          <div className="empty-state success">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            <p>Network passes all checks</p>
          </div>
        ) : (
          actions.issues.map((i, k) => (
            <div key={k} className={`vcard ${i.t}`} role="alert">
              <span className="vicon" aria-hidden="true">{i.icon}</span>
              <div className="vtxt" dangerouslySetInnerHTML={{ __html: i.message }} />
            </div>
          ))
        )}
      </div>

      <div className={`rtab-content${actions.tab === 'node' ? ' show' : ''}`} role="tabpanel" id="node-panel" aria-labelledby="node-tab">
        <NodePopup />
      </div>

      <div className={`rtab-content${actions.tab === 'placemark' ? ' show' : ''}`} role="tabpanel" id="placemark-panel" aria-labelledby="placemark-tab">
        <PlacemarkPopup />
      </div>

      <div className={`rtab-content${actions.tab === 'chat' ? ' show' : ''}`} role="tabpanel" id="chat-panel" aria-labelledby="chat-tab">
        <CHAT_MSGS messages={actions.chat} value={actions.chatValue} setValue={actions.setChatValue} onSend={actions.onSendChat} />
      </div>
    </aside>
  );
}