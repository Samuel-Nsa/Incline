// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Floating Map Control Stack
//  Top-right floating controls: Globe/3D/2D, Map Theme, Fit Bounds, Locate, +/- zoom
// ═════════════════════════════════════════════════════════════════════════════
import { usePlanner } from '../store';

export function MapControls() {
  const {
    projection,
    setProjection,
    orbitMode,
    setOrbitMode,
  } = usePlanner();

  return (
    <div className="map-controls" role="group" aria-label="Map controls">
      {/* Globe/3D/2D Toggle */}
      <button
        className="map-ctrl-btn"
        onClick={() => setProjection(projection === 'globe' ? 'mercator' : 'globe')}
        title={projection === 'globe' ? 'Switch to 2D Mercator' : 'Switch to 3D Globe'}
        aria-label={projection === 'globe' ? '3D Globe mode' : '2D Map mode'}
        type="button"
      >
        {projection === 'globe' ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M2 12h20" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9h18" />
            <path d="M9 21V9" />
          </svg>
        )}
      </button>

      {/* Orbit Toggle */}
      <button
        className={`map-ctrl-btn${orbitMode ? ' active' : ''}`}
        onClick={() => setOrbitMode(!orbitMode)}
        title={orbitMode ? 'Stop auto-rotate' : 'Start auto-rotate (orbit)'}
        aria-label={orbitMode ? 'Orbit mode active' : 'Start orbit mode'}
        aria-pressed={orbitMode}
        type="button"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M23 4v6" />
          <path d="M17 20h6" />
          <path d="M1 18h6" />
          <path d="M5 4h6" />
          <path d="M4 17a9 9 0 0 0 10.75 5.25" />
          <path d="M13.75 6.75a9 9 0 0 1 10.75 5.25" />
        </svg>
      </button>

      {/* Map Theme Toggle */}
      <button
        className="map-ctrl-btn"
        title="Toggle map theme"
        aria-label="Map theme"
        type="button"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="3" />
          <line x1="12" y1="21" x2="12" y2="23" />
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <line x1="1" y1="12" x2="3" y2="12" />
          <line x1="21" y1="12" x2="23" y2="12" />
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </svg>
      </button>

      {/* Fit Bounds */}
      <button
        className="map-ctrl-btn"
        title="Fit all nodes"
        aria-label="Fit bounds"
        type="button"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </button>

      {/* Locate Me */}
      <button
        className="map-ctrl-btn"
        title="Locate me"
        aria-label="Locate me"
        type="button"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
        </svg>
      </button>

      {/* Zoom In */}
      <button
        className="map-ctrl-btn"
        title="Zoom in (+)"
        aria-label="Zoom in"
        type="button"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <line x1="11" y1="8" x2="11" y2="14" />
          <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
      </button>

      {/* Zoom Out */}
      <button
        className="map-ctrl-btn"
        title="Zoom out (−)"
        aria-label="Zoom out"
        type="button"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
      </button>
    </div>
  );
}