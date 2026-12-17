// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Left Panel (Layers / Link Filters / OSM Data / Tools / NL Agent)
//  Modern, collapsible sections with improved visual hierarchy
// ════════════════════════════════════════════════════════════════════════════
import { useState, useMemo } from 'react';
import { usePlanner, type PlannerActions } from '../store';
import {
  HINTS,
  NODE_TOOLS,
  PLACEMARK_TOOLS,
  DRAW_TOOLS,
  SELECT_TOOL,
  DELETE_TOOL,
} from '../constants';
import type { OsmToggles } from '@geofiber/core';
import type { ProjectionMode } from '@geofiber/map';

function ToolButton({
  active,
  label,
  dot,
  onClick,
  danger,
  tooltip,
}: {
  active: boolean;
  label: string;
  dot?: string;
  onClick: () => void;
  danger?: boolean;
  tooltip?: string;
}) {
  return (
    <button
      className={`tbtn${active ? ' on' : ''}${danger ? ' danger' : ''}`}
      onClick={onClick}
      title={tooltip}
      aria-pressed={active}
      aria-label={label}
    >
      {dot ? <span className={`tdot ${dot}`} aria-hidden="true" /> : null}
      <span className="tbtn-label">{label}</span>
    </button>
  );
}

function LayerRow({
  name,
  dot,
  on,
  onClick,
  badge,
}: {
  name: string;
  dot: string;
  on: boolean;
  onClick: () => void;
  badge?: string;
}) {
  return (
    <button
      className={`layer${on ? ' on' : ''}`}
      onClick={onClick}
      aria-pressed={on}
      aria-label={name}
    >
      <span className={`layer-dot ${dot}`} aria-hidden="true" />
      <span className="layer-name">{name}</span>
      {badge && <span className="layer-badge">{badge}</span>}
      <span className={`layer-tog${on ? ' on' : ''}`} aria-hidden="true" />
    </button>
  );
}

function CollapsibleSection({
  title,
  children,
  defaultOpen = true,
  icon,
  className = '',
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  icon?: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={`psec${className}`}>
      <button
        className="phead"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={`${title.toLowerCase().replace(/\s+/g, '-')}-content`}
        type="button"
      >
        <span className="phead-title">
          {icon && <span className="phead-icon" aria-hidden="true">{icon}</span>}
          {title}
        </span>
        <span className={`phead-chevron${open ? ' open' : ''}`} aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </button>
      <div
        id={`${title.toLowerCase().replace(/\s+/g, '-')}-content`}
        className={`psec-content${open ? ' open' : ''}`}
        role="region"
        aria-label={`${title} content`}
      >
        {children}
      </div>
    </div>
  );
}

const CABLE_TAGS: { t: 'all' | 'single' | 'multi' | 'micro'; label: string }[] = [
  { t: 'all', label: 'All' },
  { t: 'single', label: 'SMF' },
  { t: 'multi', label: 'MMF' },
  { t: 'micro', label: 'Micro' },
];

const OSM_CATEGORIES: { key: keyof OsmToggles; name: string; color: string }[] = [
  { key: 'roads', name: 'Roads', color: 'var(--color-a1)' },
  { key: 'buildings', name: 'Buildings', color: 'var(--color-g1)' },
  { key: 'poles', name: 'Poles', color: 'var(--color-w1)' },
  { key: 'duct', name: 'Ducts', color: 'var(--color-jnc)' },
];

export function Toolbar({ actions }: { actions: PlannerActions }) {
  const {
    tool,
    setTool,
    osmOn,
    toggleOsm,
    heatOn,
    toggleHeat,
    distFilter,
    setDistFilter,
    cableTag,
    setCableTag,
    overtureOn,
    toggleOverture,
    selectedId,
  } = usePlanner();
  const [loc, setLoc] = useState('');

  const activeOsmCount = useMemo(() =>
    Object.values(osmOn).filter(Boolean).length, [osmOn]);

  return (
    <aside className="pl" role="complementary" aria-label="Tools and layers">
      {/* Panel Resizer */}
      <div className="panel-resizer panel-resizer-left" role="separator" aria-label="Resize left panel" tabIndex={0} />

      {/* PROJECT LAYERS */}
      <CollapsibleSection title="Project Layers" icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></svg>}>
        <LayerRow name="Active Map" dot="ld-map" on={true} onClick={() => undefined} />
        <LayerRow
          name="OSM Vector Engine"
          dot="ld-osm"
          on={osmOn.roads || osmOn.buildings || osmOn.poles || osmOn.duct}
          onClick={actions.onFetchOsm}
          badge={activeOsmCount > 0 ? String(activeOsmCount) : undefined}
        />
        <LayerRow
          name="Density Heatmap"
          dot="ld-heat"
          on={heatOn}
          onClick={toggleHeat}
        />
      </CollapsibleSection>

      {/* OVERTURE MAPS VECTOR DATASETS */}
      <CollapsibleSection title="Overture Maps" icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 12c0-5.5-.5-6-6-6s-6 1-6 6 1 6 6 6 6-1 6-6z" /><circle cx="12" cy="12" r="3" /></svg>}>
        <div className="ftag-row" role="group" aria-label="Overture Maps toggles">
          <LayerRow
            name="3D Buildings"
            dot="ld-osm"
            on={overtureOn.buildings}
            onClick={() => toggleOverture('buildings')}
          />
          <LayerRow
            name="3D Roads"
            dot="ld-osm"
            on={overtureOn.roads}
            onClick={() => toggleOverture('roads')}
          />
          <LayerRow
            name="Places"
            dot="ld-osm"
            on={overtureOn.places}
            onClick={() => toggleOverture('places')}
          />
          <LayerRow
            name="Base Imagery"
            dot="ld-map"
            on={overtureOn.base}
            onClick={() => toggleOverture('base')}
          />
        </div>
        <div style={{ marginTop: 'var(--space-3)', fontSize: '0.5625rem', color: 'var(--color-t3)', fontFamily: 'var(--font-mono)' }}>
          Overture Maps tiles available for the map.
        </div>
      </CollapsibleSection>

      {/* DATA QUERY (bounding-box fetch) */}
      <CollapsibleSection title="Data Query" icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" /><rect x="7" y="7" width="10" height="10" /></svg>}>
        <div className="filter-group">
          <span className="filter-label">Bounding Box Fetch</span>
          <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
            <button
              className="tbtn"
              style={{ flex: 1 }}
              onClick={() => {
                const t = window.prompt(
                  'Fetch nodes within the current viewport? Enter max results (default 500):',
                  '500',
                );
                if (t !== null) {
                  actions.onFetchOsm();
                }
              }}
              type="button"
              aria-label="Fetch nodes in viewport"
            >
              Fetch Nodes ({selectedId ? 1 : 0} sel)
            </button>
            <button
              className="tbtn"
              style={{ flex: 1 }}
              onClick={() => actions.onFetchOsm()}
              type="button"
              aria-label="Fetch buildings in viewport"
            >
              Fetch Buildings
            </button>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button
              className="tbtn"
              style={{ flex: 1 }}
              onClick={() => actions.onFetchOsm()}
              type="button"
              aria-label="Fetch poles in viewport"
            >
              Fetch Poles
            </button>
            <button
              className="tbtn"
              style={{ flex: 1 }}
              onClick={actions.onClearOsm}
              type="button"
              aria-label="Clear fetched data"
            >
              Clear All
            </button>
          </div>
        </div>
        <div
          className="ai-status osm-status"
          style={{ marginTop: 'var(--space-2)', cursor: 'pointer' }}
          onClick={actions.onFetchOsm}
          role="status"
          aria-live="polite"
        >
          <span
            className="status-dot"
            style={{
              background:
                actions.osmCls === 'err'
                  ? 'var(--color-e1)'
                  : actions.osmCls === 'ld'
                    ? 'var(--color-w1)'
                    : 'var(--color-g1)',
            }}
          />
          <span className="status-text" style={{ color: 'var(--color-t2)' }}>
            {actions.osmTxt}
          </span>
        </div>
      </CollapsibleSection>

      {/* LINK FILTERS */}
      <CollapsibleSection title="Link Filters" icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>}>
        <div className="filter-group">
          <span className="filter-label">Cable Types</span>
          <div className="ftag-row" role="radiogroup" aria-label="Cable type filter">
            {CABLE_TAGS.map((c) => (
              <button
                key={c.t}
                className={`ftag${cableTag === c.t ? ' on' : ''}`}
                onClick={() => setCableTag(c.t)}
                role="radio"
                aria-checked={cableTag === c.t}
                aria-label={c.label}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <div className="slider-wrap">
            <div className="slider-lbl">
              <span>Max Distance</span>
              <span>{distFilter === 0 ? 'Any' : `${distFilter}m`}</span>
            </div>
            <input
              type="range"
              min={0}
              max={5000}
              step={100}
              value={distFilter}
              onChange={(e) => setDistFilter(Number(e.target.value))}
              aria-label="Maximum link distance filter"
            />
          </div>
        </div>
      </CollapsibleSection>

      {/* OSM DATA */}
      <CollapsibleSection title="OSM Data" icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>}>
        <div className="osm-search" style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
          <input
            className="inp"
            placeholder="Area / address…"
            value={loc}
            onChange={(e) => setLoc(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') actions.onGeocode(loc);
            }}
            aria-label="Search location"
          />
          <button className="btn-go" onClick={() => actions.onGeocode(loc)} type="button">
            Go
          </button>
        </div>
        <div className="ftag-row" role="group" aria-label="OSM layer toggles">
          {OSM_CATEGORIES.map((c) => (
            <button
              key={c.key}
              className={`ftag${osmOn[c.key] ? ' on' : ''}`}
              onClick={() => toggleOsm(c.key)}
              role="switch"
              aria-checked={osmOn[c.key]}
              aria-label={c.name}
              style={{ borderColor: osmOn[c.key] ? c.color : 'var(--color-b2)', color: osmOn[c.key] ? c.color : 'var(--color-t3)', background: osmOn[c.key] ? `${c.color}1A` : 'transparent' }}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
          <button className="btn-osm" onClick={actions.onFetchOsm} type="button">
            Fetch OSM
          </button>
          <button className="btn-osm-clear" onClick={actions.onClearOsm} type="button" aria-label="Clear OSM layers">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div
          className="ai-status osm-status"
          style={{ marginTop: 'var(--space-2)', cursor: 'pointer' }}
          onClick={actions.onFetchOsm}
          role="status"
          aria-live="polite"
        >
          <span
            className="status-dot"
            style={{
              background:
                actions.osmCls === 'err'
                  ? 'var(--color-e1)'
                  : actions.osmCls === 'ld'
                    ? 'var(--color-w1)'
                    : 'var(--color-g1)',
            }}
          />
          <span className="status-text" style={{ color: 'var(--color-t2)' }}>
            {actions.osmTxt}
          </span>
        </div>
      </CollapsibleSection>

      {/* MAP VIEW (3D Globe controls) */}
      <CollapsibleSection title="Map View" icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>}>
        <div className="filter-group">
          <span className="filter-label">Projection</span>
          <div className="ftag-row" role="radiogroup" aria-label="Map projection">
            {(['globe', 'mercator'] as ProjectionMode[]).map((p) => (
              <button
                key={p}
                className={`ftag${actions.projection === p ? ' on' : ''}`}
                onClick={() => actions.setProjection(p)}
                role="radio"
                aria-checked={actions.projection === p}
                aria-label={p === 'globe' ? '3D Globe' : '2D Mercator'}
              >
                {p === 'globe' ? '🌐 Globe' : '🗺️ 2D'}
              </button>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={actions.orbitMode}
              onChange={(e) => actions.setOrbitMode(e.target.checked)}
              style={{ width: 16, height: 16, cursor: 'pointer' }}
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--color-t2)' }}>
              Globe Orbit (auto-rotate)
            </span>
          </label>
        </div>
        <div style={{ marginTop: 'var(--space-2)', fontSize: '0.5625rem', color: 'var(--color-t3)', fontFamily: 'var(--font-mono)' }}>
          Globe: true 3D sphere with terrain · Mercator: flat 2D/3D map
        </div>
      </CollapsibleSection>

      {/* PLACE NODES */}
      <CollapsibleSection title="Place Nodes" defaultOpen={true} icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>}>
        <div className="tools-grid" role="group" aria-label="Node placement tools">
          {NODE_TOOLS.map((t) => (
            <ToolButton
              key={t.tool}
              active={tool === t.tool}
              label={t.label}
              dot={t.dot}
              onClick={() => setTool(t.tool)}
              tooltip={t.label}
            />
          ))}
        </div>
      </CollapsibleSection>

      {/* PLACE MARKERS */}
      <CollapsibleSection title="Place Markers" icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>}>
        <div className="tools-grid" role="group" aria-label="Marker placement tools">
          {PLACEMARK_TOOLS.map((t) => (
            <ToolButton
              key={t.tool}
              active={tool === t.tool}
              label={t.label}
              dot={t.dot}
              onClick={() => setTool(t.tool)}
              tooltip={t.label}
            />
          ))}
        </div>
      </CollapsibleSection>

      {/* DRAW FIBER */}
      <CollapsibleSection title="Draw Fiber" defaultOpen={true} icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>}>
        <div className="tools-grid" role="group" aria-label="Fiber drawing tools">
          <ToolButton
            active={tool === SELECT_TOOL.tool}
            label={SELECT_TOOL.label}
            dot={SELECT_TOOL.dot}
            onClick={() => setTool(SELECT_TOOL.tool)}
            tooltip="Select (V)"
          />
          {DRAW_TOOLS.map((t) => (
            <ToolButton
              key={t.tool}
              active={tool === t.tool}
              label={t.label}
              dot={t.dot}
              onClick={() => setTool(t.tool)}
              tooltip={t.label}
            />
          ))}
          <ToolButton
            active={tool === DELETE_TOOL.tool}
            label={DELETE_TOOL.label}
            dot={DELETE_TOOL.dot}
            danger
            onClick={() => setTool(DELETE_TOOL.tool)}
            tooltip="Delete (D)"
          />
        </div>
        <div className="tool-hint" role="status" aria-live="polite">
          {HINTS[tool]}
        </div>
      </CollapsibleSection>

      {/* GEO-LLM AGENT */}
      <CollapsibleSection title="GEO-LLM Agent" icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 8V4H8" /><rect x="8" y="14" width="16" height="6" rx="2" /><path d="M12 18h.01" /></svg>}>
        <div className="nl-box">
          <div className="nl-label">Natural Language Command</div>
          <textarea
            className="nl-inp"
            placeholder="e.g. fetch roads, run shortest path, validate network…"
            value={actions.nlValue}
            onChange={(e) => actions.setNlValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                actions.onNl();
              }
            }}
            aria-label="Natural language command input"
            rows={3}
          />
          <button className="nl-btn" onClick={actions.onNl} type="button" disabled={!actions.aiAvailable}>
            <span>Run Command</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </button>
          <div className="nl-out">{actions.nlOut || '→ Awaiting command…'}</div>
        </div>
      </CollapsibleSection>

      {/* CLEAR NETWORK */}
      <div className="psec psec-danger">
        <button className="tbtn danger" style={{ width: '100%' }} onClick={actions.onClearAll} type="button">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{marginRight: 'var(--space-2)'}}>
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
          Clear Network
        </button>
      </div>
    </aside>
  );
}