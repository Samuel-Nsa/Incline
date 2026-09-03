// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Left Sidebar (CollapsiblePanel wrapping the tools toolbar)
//  Section 1: Base Map & Vector Toggles (Overture Maps, OSM Vector Engine, Density Heatmaps)
//  Section 2: Data Query (Bounding-box fetching for nodes, buildings, poles)
//  Section 3: Place Nodes (OLT, Splitter, ONT, Junctions) & Markers
//  Section 4: Natural Language Command Input box
//  ════════════════════════════════════════════════════════════════════════════
import { CollapsiblePanel } from './CollapsiblePanel';
import { Toolbar } from './Toolbar';
import type { PlannerActions } from '../store';

interface Props {
  open: boolean;
  onToggle: () => void;
  actions: PlannerActions;
}

/**
 * LeftSidebar — collapsible left panel containing the tools, layers, and
 * data-query UI. Wraps Toolbar in a CollapsiblePanel with a chevron toggle.
 */
export function LeftSidebar({ open, onToggle, actions }: Props) {
  return (
    <CollapsiblePanel
      side="left"
      open={open}
      onToggle={onToggle}
      label="Toolbox & Layers"
    >
      <Toolbar actions={actions} />
    </CollapsiblePanel>
  );
}
