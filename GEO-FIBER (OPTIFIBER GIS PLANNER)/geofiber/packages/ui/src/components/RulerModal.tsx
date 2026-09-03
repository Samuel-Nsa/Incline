// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Measurement & Ruler Tool Modal
//  Draggable dialog with tabs for Line / Path / Polygon / Circle / 3D path /
//  3D polygon measurement. Hooks into CesiumJS geometry/measurement utilities.
// ════════════════════════════════════════════════════════════════════════════
import { useEffect, useCallback } from 'react';
import { usePlanner, type MeasureMode, type MeasureUnit } from '../store';
import { DraggableModal } from './DraggableModal';
import { MEASURE_MODES, MEASURE_UNITS, type MeasureModeDef, type MeasureUnitDef } from '../constants';

/** Format a distance value in metres into the selected display unit. */
function formatDistance(meters: number, unit: MeasureUnit): string {
  switch (unit) {
    case 'kilometers':
      return `${(meters / 1000).toFixed(3)} km`;
    case 'feet':
      return `${(meters * 3.28084).toFixed(1)} ft`;
    case 'miles':
      return `${(meters / 1609.344).toFixed(3)} mi`;
    default:
      return `${meters.toFixed(1)} m`;
  }
}

// SVG icons for each measurement mode tab
const MODE_ICONS: Record<MeasureMode, JSX.Element> = {
  line: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="5" y1="5" x2="19" y2="19" /></svg>,
  path: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="5 5 19 19 13 19 13 9" /></svg>,
  polygon: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="3 6 8 1 16 6 13 18 8 15 3 18z" /></svg>,
  circle: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="8" /><line x1="12" y1="12" x2="16" y2="12" /></svg>,
  '3dpath': <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12l8-8v4l8-8v12" /><line x1="2" y1="20" x2="22" y2="20" /></svg>,
  '3dpolygon': <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="3 6 8 1 16 6" /><path d="M3 18l5-5" /><path d="M19 15l-5 5" /></svg>,
};

/** Format a number with a subtle typographic style. */
function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="measure-metric">
      <span className="mlbl">{label}</span>
      <span className="mval">{value}</span>
    </div>
  );
}

interface Props {
  /** Cesium viewer reference for measurement operations. */
  viewer: object | null;
  onSave: () => void;
  onClear: () => void;
}

export function RulerModal({ viewer, onSave, onClear }: Props) {
  const {
    activeModal,
    setActiveModal,
    measureMode,
    setMeasureMode,
    measureUnit,
    setMeasureUnit,
    measurement,
    setMeasurement,
    mouseNavEnabled,
    setMouseNavEnabled,
  } = usePlanner();

  const open = activeModal === 'ruler';

  // ── Live measurement update (hook into Cesium scene) ──
  useEffect(() => {
    if (!open || !viewer) return;
    // Cesium measurement would be driven by screen-space events here.
    // For now, we report whatever the App passes via store measurement state.
    void viewer;
  }, [open, viewer, measureMode, measureUnit, mouseNavEnabled]);

  const handleMode = useCallback((m: MeasureMode) => setMeasureMode(m), [setMeasureMode]);
  const handleUnit = useCallback((u: MeasureUnit) => setMeasureUnit(u), [setMeasureUnit]);
  const handleSave = () => { onSave(); setActiveModal(null); };
  const handleClear = () => { setMeasurement(null); onClear(); };
  const handleClose = () => { setActiveModal(null); };

  const mapLen = measurement?.mapLength ?? 0;
  const gndLen = measurement?.groundLength ?? 0;
  const heading = measurement?.heading ?? 0;

  return (
    <DraggableModal
      id="ruler"
      title="Measurement & Ruler Tool"
      icon={
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="5" y1="5" x2="19" y2="19" />
          <path d="M12 2v4m0 16v4M2 12h4m16 0h4" />
        </svg>
      }
      open={open}
      onClose={handleClose}
      size="md"
      footer={
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <button className="modal-btn" onClick={handleClear} type="button" aria-label="Clear measurement">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
          <button className="modal-btn modal-btn-ghost" onClick={handleClose} type="button">
            Cancel
          </button>
          <button className="modal-btn modal-btn-primary" onClick={handleSave} type="button">
            Save
          </button>
        </div>
      }
    >
      {/* Measurement mode tabs */}
      <div className="modal-tabs" role="tablist" aria-label="Measurement mode">
        {MEASURE_MODES.map((m: MeasureModeDef) => (
          <button
            key={m.id}
            className={`modal-tab${measureMode === m.id ? ' on' : ''}`}
            onClick={() => handleMode(m.id)}
            role="tab"
            aria-selected={measureMode === m.id}
            aria-label={m.label}
            title={m.label}
            type="button"
          >
            <span aria-hidden="true">{MODE_ICONS[m.id]}</span>
          </button>
        ))}
      </div>

      {/* Tab content: Line mode shows real-time metrics */}
      <div className="modal-tab-content">
        {measureMode === 'line' && (
          <>
            <MetricRow label="Map Length" value={measurement ? formatDistance(mapLen, measureUnit) : '—'} />
            <MetricRow label="Ground Length" value={measurement ? formatDistance(gndLen, measureUnit) : '—'} />
            <MetricRow label="Heading" value={measurement ? `${heading.toFixed(1)}°` : '—'} />

            <div className="modal-field">
              <label className="modal-field-label" htmlFor="measure-unit">Units</label>
              <select
                id="measure-unit"
                className="modal-input"
                value={measureUnit}
                onChange={(e) => handleUnit(e.target.value as MeasureUnit)}
                style={{ padding: 'var(--space-1) var(--space-3)', height: '32px' }}
              >
                {MEASURE_UNITS.map((u: MeasureUnitDef) => (
                  <option key={u.id} value={u.id}>{u.label}</option>
                ))}
              </select>
            </div>

            <div className="modal-field" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', justifyContent: 'space-between' }}>
              <label className="modal-field-label" htmlFor="mouse-nav" style={{ marginBottom: 0 }}>Mouse Navigation</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)', cursor: 'pointer' }}>
                <input
                  id="mouse-nav"
                  type="checkbox"
                  checked={mouseNavEnabled}
                  onChange={(e) => setMouseNavEnabled(e.target.checked)}
                  style={{ width: 14, height: 14, cursor: 'pointer' }}
                />
                <span style={{ fontSize: '0.6875rem', color: 'var(--color-t2)' }}>Enable during drawing</span>
              </label>
            </div>
          </>
        )}

        {measureMode !== 'line' && (
          <div style={{ padding: 'var(--space-4)', textAlign: 'center', color: 'var(--color-t3)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
            {MEASURE_MODES.find((m) => m.id === measureMode)?.description || 'Select a measurement mode.'}
            <div style={{ marginTop: 'var(--space-2)', fontSize: '0.625rem', opacity: 0.6 }}>
              Click on the globe to begin measuring. Right-click to cancel.
            </div>
          </div>
        )}
      </div>
    </DraggableModal>
  );
}
