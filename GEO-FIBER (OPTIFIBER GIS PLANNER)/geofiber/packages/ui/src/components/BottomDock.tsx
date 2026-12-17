// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Bottom Dock (floating action bar)
//  Horizontal toolbar for fast action triggers: Shortest Path, Min-Spanning
//  Tree, Validate, Clear Paths, Import, Export. Mirrors the inline
//  toolbar that was previously baked into App.tsx.
// ════════════════════════════════════════════════════════════════════════════
import { useRef } from 'react';
import { useExports } from '../useExports';
import { ExportMenu } from './ExportMenu';
import type { PlannerActions } from '../store';

interface Props {
  actions: PlannerActions;
}

export function BottomDock({ actions }: Props) {
  const ex = useExports();
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="bottom-dock" role="toolbar" aria-label="Action toolbar">
      <button
        className="dock-btn"
        onClick={actions.onRunDijkstra}
        title="Shortest Path (Dijkstra)"
        type="button"
        aria-label="Shortest path"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 19V5M5 12l7-7 7 7" />
        </svg>
        Shortest Path
      </button>

      <button
        className="dock-btn"
        onClick={actions.onRunMST}
        title="Minimum Spanning Tree (Kruskal)"
        type="button"
        aria-label="Minimum spanning tree"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2L2 7v10l10 5 10-5V7z" />
        </svg>
        Min-Spanning Tree
      </button>

      <button
        className="dock-btn"
        onClick={actions.onRunAnalysis}
        title="Analyze Network"
        type="button"
        aria-label="Analyze network"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2v4m0 16v4M2 12h4m16 0h4" />
        </svg>
        Analyze
      </button>

      <button
        className="dock-btn"
        onClick={actions.onValidate}
        title="Validate Network"
        type="button"
        aria-label="Validate network"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
        Validate
      </button>

      <div className="dock-sep" aria-hidden="true" />

      <button
        className="dock-btn"
        onClick={actions.onClearPaths}
        title="Clear paths / highlights"
        type="button"
        aria-label="Clear paths"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
        Clear Paths
      </button>

      <div className="dock-sep" aria-hidden="true" />

      <input
        type="file"
        ref={fileInputRef}
        accept=".geojson,.json,.kml,.kmz,.csv,application/geo+json,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz+xml,text/csv"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          try {
            const result = await ex.importFile(file);
            if (result.warnings.length) actions.showImportWarnings(result.warnings);
            if (result.nodes.length === 0 && result.edges.length === 0 && result.placemarks.length === 0) {
              actions.showImportWarnings([`No importable data found in "${file.name}".`]);
              return;
            }
            actions.onImport(result);
          } catch (err) {
            actions.showImportWarnings([`Failed to parse "${file.name}": ${err instanceof Error ? err.message : String(err)}`]);
          }
        }}
        style={{ display: 'none' }}
        aria-hidden="true"
      />

      <button
        className="dock-btn"
        onClick={() => fileInputRef.current?.click()}
        title="Import GeoJSON / KML / KMZ / CSV"
        type="button"
        aria-label="Import file"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        Import
      </button>

      <ExportMenu />
    </div>
  );
}
