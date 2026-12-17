// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Collapsible Panel (glassmorphism wrapper with slide chevron)
//  Wraps the left (toolbox) and right (telemetry) panels. Each panel has a
//  chevron toggle at its near edge that slides it off-screen via translateX.
//  When collapsed, the MapLibre viewport expands to fill the freed real estate.
// ════════════════════════════════════════════════════════════════════════════
import { type ReactNode } from 'react';

export type PanelSide = 'left' | 'right';

interface Props {
  side: PanelSide;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  /** The chevron button label for accessibility. */
  label: string;
}

/**
 * Renders a slide-out panel with a chevron toggle button.
 * The panel slides left (off-screen to the left) when `open` is false
 * for side="left", or right when side="right".
 */
export function CollapsiblePanel({ side, open, onToggle, children, label }: Props) {
  return (
    <>
      {/* Slide container */}
      <div
        className={`panel-slide-wrap ${side === 'left' ? 'left' : 'right'}${open ? '' : ' collapsed'}`}
      >
        <aside
          className={side === 'left' ? 'pl' : 'pr'}
          role="complementary"
          aria-label={label}
          aria-hidden={!open}
        >
          {/* Collapse chevron */}
          <button
            className={`panel-collapse-btn ${side}`}
            onClick={onToggle}
            aria-label={open ? `Collapse ${label}` : `Expand ${label}`}
            title={open ? `Collapse ${label}` : `Expand ${label}`}
            type="button"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {side === 'left' ? (
                <polyline points="15 18 9 12 15 6" />
              ) : (
                <polyline points="9 18 15 12 9 6" />
              )}
            </svg>
          </button>
          {children}
        </aside>
      </div>
    </>
  );
}
