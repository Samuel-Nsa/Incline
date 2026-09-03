// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Google-Earth-style Navigation
//  A rotating compass (drag to rotate / click to reset north) plus a
//  compact zoom control. Mirrors Earth's bottom-right nav widget.
// ════════════════════════════════════════════════════════════════════════════
import { useRef, useState } from 'react';

interface Props {
  bearing: number;
  onRotate: (b: number) => void;
  onResetNorth: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

function angleAt(el: HTMLElement, clientX: number, clientY: number): number {
  const r = el.getBoundingClientRect();
  return (Math.atan2(clientY - (r.top + r.height / 2), clientX - (r.left + r.width / 2)) * 180) / Math.PI;
}

export function Compass({ bearing, onRotate, onResetNorth, onZoomIn, onZoomOut }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ start: number; bearing: number } | null>(null);
  const downPos = useRef<{ x: number; y: number } | null>(null);
  const [hovered, setHovered] = useState(false);

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.compass-center')) return;
    if (!ref.current) return;
    drag.current = { start: angleAt(ref.current, e.clientX, e.clientY), bearing };
    downPos.current = { x: e.clientX, y: e.clientY };
    ref.current.setPointerCapture(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drag.current || !ref.current) return;
    const a = angleAt(ref.current, e.clientX, e.clientY);
    let d = a - drag.current.start;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    onRotate(drag.current.bearing - d);
  };

  const onUp = (e: React.PointerEvent) => {
    const moved = downPos.current
      ? Math.hypot(e.clientX - downPos.current.x, e.clientY - downPos.current.y) > 5
      : false;
    drag.current = null;
    downPos.current = null;
    ref.current?.releasePointerCapture?.(e.pointerId);
    if (!moved) onResetNorth();
  };

  const normalizedBearing = ((bearing % 360) + 360) % 360;

  return (
    <div className="nav-cluster">
      <div
        className="compass"
        ref={ref}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        title="Drag to rotate · click to reset north"
        role="img"
        aria-label={`Map rotation: ${Math.round(normalizedBearing)}°`}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {/* Outer ring */}
          <circle cx="50" cy="50" r="47" fill="none" stroke="var(--color-b2)" strokeWidth="1.5" />
          {/* Cardinal markers */}
          <g transform={`rotate(${-normalizedBearing} 50 50)`}>
            {/* North - prominent */}
            <line x1="50" y1="8" x2="50" y2="18" stroke="var(--color-e1)" strokeWidth="2.5" strokeLinecap="round" />
            <text x="50" y="30" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--color-e1)" fontFamily="var(--font-mono)">N</text>

            {/* South */}
            <line x1="50" y1="82" x2="50" y2="92" stroke="var(--color-t3)" strokeWidth="1.5" strokeLinecap="round" />
            <text x="50" y="98" textAnchor="middle" fontSize="8" fontWeight="600" fill="var(--color-t3)" fontFamily="var(--font-mono)">S</text>

            {/* East */}
            <line x1="82" y1="50" x2="92" y2="50" stroke="var(--color-t3)" strokeWidth="1.5" strokeLinecap="round" />
            <text x="98" y="54" textAnchor="middle" fontSize="8" fontWeight="600" fill="var(--color-t3)" fontFamily="var(--font-mono)">E</text>

            {/* West */}
            <line x1="8" y1="50" x2="18" y2="50" stroke="var(--color-t3)" strokeWidth="1.5" strokeLinecap="round" />
            <text x="2" y="54" textAnchor="middle" fontSize="8" fontWeight="600" fill="var(--color-t3)" fontFamily="var(--font-mono)">W</text>

            {/* Degree markers */}
            {Array.from({ length: 36 }).map((_, i) => {
              const angle = (i * 10 * Math.PI) / 180;
              const isCardinal = i % 9 === 0;
              const isOrdinal = i % 3 === 0 && !isCardinal;
              const r1 = isCardinal ? 38 : isOrdinal ? 40 : 42;
              const r2 = 47;
              return (
                <line
                  key={i}
                  x1={50 + r1 * Math.sin(angle)}
                  y1={50 - r1 * Math.cos(angle)}
                  x2={50 + r2 * Math.sin(angle)}
                  y2={50 - r2 * Math.cos(angle)}
                  stroke={isCardinal ? 'var(--color-t3)' : isOrdinal ? 'var(--color-b2)' : 'var(--color-b1)'}
                  strokeWidth={isCardinal ? 1.5 : isOrdinal ? 1 : 0.5}
                />
              );
            })}
          </g>
        </svg>
        <button
          className="compass-center"
          onClick={(e) => { e.stopPropagation(); onResetNorth(); }}
          aria-label="Reset north"
          type="button"
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="12" y1="2" x2="12" y2="6" />
            <line x1="12" y1="18" x2="12" y2="22" />
          </svg>
        </button>
        {hovered && (
          <div className="compass-bearing" aria-hidden="true">
            {Math.round(normalizedBearing)}°
          </div>
        )}
      </div>

      <div className="zoom-ctl" role="group" aria-label="Zoom controls">
        <button
          className="zoom-btn"
          onClick={onZoomIn}
          title="Zoom in (+)"
          aria-label="Zoom in"
          type="button"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
            <line x1="11" y1="8" x2="11" y2="14" />
            <line x1="8" y1="11" x2="14" y2="11" />
          </svg>
        </button>
        <button
          className="zoom-btn zoom-reset"
          onClick={onResetNorth}
          title="Reset view (N)"
          aria-label="Reset north and view"
          type="button"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="12" y1="2" x2="12" y2="6" />
            <line x1="12" y1="18" x2="12" y2="22" />
          </svg>
        </button>
        <button
          className="zoom-btn"
          onClick={onZoomOut}
          title="Zoom out (−)"
          aria-label="Zoom out"
          type="button"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
            <line x1="8" y1="11" x2="14" y2="11" />
          </svg>
        </button>
      </div>
    </div>
  );
}