// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Google-Earth-style Menu Bar
//  Dropdown menus (File / Edit / View / Tools / Help) wired to the
//  existing planner actions + store toggles.
// ════════════════════════════════════════════════════════════════════════════
import { useEffect, useRef, useState, useCallback } from 'react';
import { usePlanner, type PlannerActions } from '../store';
import { useExports } from '../useExports';
import { NODE_TOOLS, DRAW_TOOLS, SELECT_TOOL, DELETE_TOOL } from '../constants';

interface MenuItem {
  label: string;
  ico?: string;
  key?: string;
  onClick?: () => void;
  checked?: boolean;
  disabled?: boolean;
  sep?: boolean;
  danger?: boolean;
}

interface MenuDef {
  name: string;
  items: MenuItem[];
}

export function MenuBar({ actions }: { actions: PlannerActions }) {
  const store = usePlanner();
  const { tool, setTool, osmOn, toggleOsm, heatOn, toggleHeat } = store;
  const ex = useExports();
  const [open, setOpen] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const menuRefs = useRef<Record<string, HTMLDivElement>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpen(null);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  // ── Import handler ──────────────────────────────────────
  async function onImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = ''; // allow re-selecting the same file
    try {
      const result = await ex.importFile(file);
      if (result.warnings.length) {
        actions.showImportWarnings(result.warnings);
      }
      if (result.nodes.length === 0 && result.edges.length === 0 && result.placemarks.length === 0) {
        actions.showImportWarnings([`No importable data found in "${file.name}".`]);
        return;
      }
      actions.onImport(result);
    } catch (err) {
      actions.showImportWarnings([`Failed to parse "${file.name}": ${err instanceof Error ? err.message : String(err)}`]);
    }
  }

  // Keyboard navigation — handled on the .m-menu container so it catches
  // key events from both the title button and the dropdown items.
  const handleKeyDown = useCallback((e: React.KeyboardEvent, menuName: string) => {
    const menu = menuRefs.current[menuName];
    if (!menu) return;

    const items = Array.from(menu.querySelectorAll<HTMLButtonElement>('.m-item:not(.disabled)'));
    const currentIndex = items.findIndex(item => item === document.activeElement);

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        const nextIndex = currentIndex < 0 ? 0 : Math.min(currentIndex + 1, items.length - 1);
        items[nextIndex]?.focus();
        break;
      case 'ArrowUp':
        e.preventDefault();
        const prevIndex = currentIndex < 0 ? items.length - 1 : Math.max(currentIndex - 1, 0);
        items[prevIndex]?.focus();
        break;
      case 'Escape':
        e.preventDefault();
        setOpen(null);
        (barRef.current?.querySelector(`[data-menu="${menuName}"]`) as HTMLElement | null)?.focus();
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        (document.activeElement as HTMLElement)?.click();
        break;
    }
  }, []);

  // Auto-focus the first item when a menu opens so arrow-key navigation works immediately.
  useEffect(() => {
    if (!open) return;
    const menu = menuRefs.current[open];
    if (!menu) return;
    const first = menu.querySelector<HTMLButtonElement>('.m-item:not(.disabled)');
    first?.focus();
  }, [open]);

  const menus: MenuDef[] = [
    {
      name: 'File',
      items: [
        { label: 'New Project', ico: '✚', key: '⌘N', onClick: actions.onClearAll },
        { label: 'Import…', ico: '⬆', key: '⌘I', onClick: () => fileInputRef.current?.click() },
        { sep: true, label: '' },
        { label: 'Export GeoJSON', ico: '⬡', key: '⌘E', onClick: ex.geojson },
        { label: 'Export KML', ico: '🔺', onClick: ex.kml },
        { label: 'Export KMZ', ico: '📦', onClick: ex.kmz },
        { label: 'Export CSV (nodes)', ico: '▦', onClick: ex.csv },
        { label: 'Export Design Report', ico: '▤', onClick: ex.report },
      ],
    },
    {
      name: 'Edit',
      items: [
        { label: 'Select Tool', ico: '➤', key: 'V', checked: tool === 'select', onClick: () => setTool(SELECT_TOOL.tool) },
        { label: 'Delete Node', ico: '✕', key: 'D', checked: tool === 'del', onClick: () => setTool(DELETE_TOOL.tool) },
        { sep: true, label: '' },
        { label: 'Clear Paths / Highlights', ico: '⌫', onClick: actions.onClearPaths },
      ],
    },
    {
      name: 'View',
      items: [
        { label: 'OSM Roads', checked: osmOn.roads, onClick: () => toggleOsm('roads') },
        { label: 'OSM Buildings', checked: osmOn.buildings, onClick: () => toggleOsm('buildings') },
        { label: 'OSM Poles', checked: osmOn.poles, onClick: () => toggleOsm('poles') },
        { label: 'OSM Ducts', checked: osmOn.duct, onClick: () => toggleOsm('duct') },
        { label: 'Density Heatmap', ico: '◍', checked: heatOn, onClick: toggleHeat },
        { sep: true, label: '' },
        { label: 'Zoom In', ico: '＋', key: '+', onClick: actions.onZoomIn },
        { label: 'Zoom Out', ico: '－', key: '−', onClick: actions.onZoomOut },
        { label: 'Reset North', ico: '⊙', key: 'N', onClick: actions.onResetNorth },
        { label: 'Reset View', ico: '⌂', onClick: actions.onResetView },
      ],
    },
    {
      name: 'Tools',
      items: [
        ...NODE_TOOLS.map((t) => ({
          label: `Place ${t.label}`,
          ico: '◆',
          checked: tool === t.tool,
          onClick: () => setTool(t.tool),
        })),
        { sep: true, label: '' },
        ...DRAW_TOOLS.map((t) => ({
          label: `Draw ${t.label}`,
          ico: '╱',
          checked: tool === t.tool,
          onClick: () => setTool(t.tool),
        })),
        { sep: true, label: '' },
        { label: 'Shortest Path (Dijkstra)', ico: '⤳', onClick: actions.onRunDijkstra },
        { label: 'Min-Tree (Kruskal)', ico: '⤢', onClick: actions.onRunMST },
        { label: 'Analyze Network', ico: '◧', onClick: actions.onRunAnalysis },
        { label: 'Validate Network', ico: '✓', onClick: actions.onValidate },
        { label: 'Fetch OSM Data', ico: '⤓', onClick: actions.onFetchOsm },
        { label: 'Ruler / Measurement', ico: '📏', onClick: () => store.setActiveModal('ruler') },
        { label: 'AI Optimizer', ico: '✦', disabled: !actions.aiAvailable, onClick: actions.onRerun },
      ],
    },
    {
      name: 'Plugins',
      items: [
        { label: 'Cesium 3D Tiles Loader', ico: '🧱', disabled: true },
        { label: 'Google Earth Integration', ico: '🌍', disabled: true },
        { label: 'Export to 3D Tiles', ico: '📦', disabled: true },
        { sep: true, label: '' },
        { label: 'Manage Plugins…', ico: '⚙', disabled: true },
      ],
    },
    {
      name: 'Help',
      items: [
        { label: 'About GEO-FIBER', ico: '?', onClick: actions.onAbout },
        { label: 'Keyboard & Tools', ico: '⌨', onClick: actions.onHelp },
      ],
    },
  ];

  const handleMenuClick = (_menuName: string, item: MenuItem) => {
    if (item.disabled) return;
    item.onClick?.();
    setOpen(null);
  };

  return (
    <>
      <nav className="menubar" ref={barRef} role="menubar" aria-label="Main menu">
        {menus.map((m) => (
          <div
            key={m.name}
            ref={(el) => { menuRefs.current[m.name] = el as HTMLDivElement; }}
            data-menu={m.name}
            className={`m-menu${open === m.name ? ' open' : ''}`}
            onMouseEnter={() => setOpen(m.name)}
            onKeyDown={(e) => handleKeyDown(e, m.name)}
            role="menu"
          >
            <button
              className="m-title"
              onClick={() => setOpen((o) => (o === m.name ? null : m.name))}
              role="menuitem"
              aria-haspopup="true"
              aria-expanded={open === m.name}
              tabIndex={0}
            >
              {m.name}
            </button>
            {open === m.name && (
              <div
                className="m-drop"
                role="menu"
              >
                {m.items.map((it, i) =>
                  it.sep ? (
                    <div key={i} className="m-sep" role="separator" />
                  ) : (
                    <button
                      key={i}
                      className={`m-item${it.disabled ? ' disabled' : ''}${it.danger ? ' danger' : ''}`}
                      onClick={() => handleMenuClick(m.name, it)}
                      role="menuitem"
                      aria-checked={it.checked}
                      aria-disabled={it.disabled}
                      tabIndex={-1}
                      disabled={it.disabled}
                    >
                      <span className="m-check" aria-hidden="true">{it.checked ? '✓' : ''}</span>
                      <span className="mi-ico" aria-hidden="true">{it.ico}</span>
                      <span className="mi-lbl">{it.label}</span>
                      <span className="mi-key">{it.key ?? ''}</span>
                    </button>
                  ),
                )}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* Hidden file input for imports (triggered by File → Import and toolbar button) */}
      <input
        type="file"
        ref={fileInputRef}
        accept=".geojson,.json,.kml,.kmz,.csv,application/geo+json,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz+xml,text/csv"
        onChange={onImport}
        style={{ display: 'none' }}
        aria-hidden="true"
      />
    </>
  );
}