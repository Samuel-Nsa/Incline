// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Top Application Bar (HeaderBar)
//  Combines the project brand/title with the Google Earth-style desktop
//  menu bar (File / Edit / View / Tools / Plugins / Help) and live
//  network status indicators (node count, AI status, session).
// ════════════════════════════════════════════════════════════════════════════
import { MenuBar } from './MenuBar';
import type { PlannerActions } from '../store';

interface Props {
  /** Node count for the status indicator. */
  nodeCount: number;
  /** Edge count for the status indicator. */
  edgeCount: number;
  /** Current session ID. */
  sessionId: string;
  /** Whether the AI (Ollama) is available. */
  aiAvailable: boolean;
  actions: PlannerActions;
}

/**
 * HeaderBar — professional dark app header with desktop menu + status.
 * Matches Google Earth Pro's top-bar + menu layout.
 */
export function HeaderBar({ nodeCount, edgeCount, sessionId, aiAvailable, actions }: Props) {
  return (
    <>
      {/* Top application bar — brand + title + status indicators */}
      <header className="topbar" role="banner">
        <div className="brand" aria-label="GEO-FIBER">
          <div className="brand-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
              <path d="M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
            </svg>
          </div>
          <span className="brand-name">GEO-FIBER</span>
          <span className="brand-ver">v1.0</span>
        </div>
        <div className="top-sep" aria-hidden="true" />
        <span className="top-title">OptiFiber GIS Planner</span>
        <div className="top-right">
          {/* Live network status indicators */}
          <div className="net-status" role="status" aria-label="Network status">
            <span className="net-count" title="Nodes">
              <span className="net-count-dot" style={{ background: 'var(--color-a1)' }} />
              <span className="net-count-val">{nodeCount}</span>
              <span className="net-count-label">nodes</span>
            </span>
            <span className="net-count" title="Edges">
              <span className="net-count-dot" style={{ background: 'var(--color-g1)' }} />
              <span className="net-count-val">{edgeCount}</span>
              <span className="net-count-label">links</span>
            </span>
            <span className="net-count" title={`Session ${sessionId}`}>
              <span className="net-count-dot" style={{ background: 'var(--color-t3)' }} />
              <span className="net-count-val">{sessionId}</span>
              <span className="net-count-label">session</span>
            </span>
          </div>

          {/* AI status indicator */}
          <div
            className="ai-status"
            title={aiAvailable ? 'Ollama connected' : 'Ollama not reachable'}
          >
            <span className={`ai-dot${aiAvailable ? ' online' : ' offline'}`} aria-hidden="true" />
            <span className="ai-txt">{aiAvailable ? 'AI READY' : 'AI OFFLINE'}</span>
          </div>
        </div>
      </header>

      {/* Desktop-style menu bar */}
      <MenuBar actions={actions} />
    </>
  );
}
