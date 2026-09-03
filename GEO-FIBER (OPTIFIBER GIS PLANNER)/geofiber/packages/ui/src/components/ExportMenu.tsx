// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Export Dropdown (Bottom Toolbar)
//  Self-contained: reads the store + calls @geofiber/core export.
// ════════════════════════════════════════════════════════════════════════════
import { useState, useRef, useEffect } from 'react';
import { useExports } from '../useExports';

export function ExportMenu() {
  const [open, setOpen] = useState(false);
  const { geojson, kml, kmz, csv, report } = useExports();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
          buttonRef.current && !buttonRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const items = [
    { label: 'GeoJSON', icon: '⬡', action: geojson, shortcut: '⌘E' },
    { label: 'KML', icon: '🔺', action: kml },
    { label: 'KMZ', icon: '📦', action: kmz },
    { label: 'CSV (nodes)', icon: '▦', action: csv },
    { label: 'Design Report', icon: '▤', action: report },
  ];

  return (
    <div className="export-menu" ref={dropdownRef}>
      <button
        ref={buttonRef}
        className="tbar-btn export-btn"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="true"
        aria-expanded={open}
        type="button"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        <span>Export</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`export-chevron${open ? ' open' : ''}`}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      <div className={`exp-drop${open ? ' show' : ''}`} role="menu">
        {items.map((item, i) => (
          <button
            key={i}
            className="exp-item"
            onClick={async () => { await item.action(); setOpen(false); }}
            role="menuitem"
            type="button"
          >
            <span className="exp-icon" aria-hidden="true">{item.icon}</span>
            <span className="exp-label">{item.label}</span>
            {item.shortcut && <span className="exp-key">{item.shortcut}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}