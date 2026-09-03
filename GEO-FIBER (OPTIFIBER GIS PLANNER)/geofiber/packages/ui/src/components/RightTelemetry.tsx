// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Right Panel (CollapsiblePanel wrapping telemetry + AI insights)
//  Section 1: AI Insight banner with action buttons (Rerun AI Optimization)
//  Section 2: Key Financial & Hardware Telemetry (Total Nodes, Cable Distance, Cost)
//  Section 3: Constraint Sliders (Fiber Density, Budget, Latency Margin)
//  Section 4: Graph Theory Stats (Nodes, Edges, Splitters, Junctions)
//  ════════════════════════════════════════════════════════════════════════════
import { CollapsiblePanel } from './CollapsiblePanel';
import { ResultsPanel } from './ResultsPanel';
import type { PlannerActions } from '../store';

interface Props {
  open: boolean;
  onToggle: () => void;
  actions: PlannerActions;
}

/**
 * RightTelemetry — collapsible right panel containing AI insights,
 * network health metrics, constraint bars, and result tabs.
 * Wraps ResultsPanel in a CollapsiblePanel with a chevron toggle.
 */
export function RightTelemetry({ open, onToggle, actions }: Props) {
  return (
    <CollapsiblePanel
      side="right"
      open={open}
      onToggle={onToggle}
      label="Telemetry & AI Insights"
    >
      <ResultsPanel actions={actions} />
    </CollapsiblePanel>
  );
}
