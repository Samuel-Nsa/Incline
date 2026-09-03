// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Icon & Symbol Selector Modal
//  Secondary popup triggered from PlacemarkModal. Allows choosing a marker
//  icon from a grid, or providing a custom URL. Color / scale / opacity
//  inputs preview the currently-selected icon.
// ════════════════════════════════════════════════════════════════════════════
import { useState, useCallback } from 'react';
import { usePlanner, type IconEditorState } from '../store';
import { DraggableModal } from './DraggableModal';
import { ICON_SYMBOLS, type IconSymbol } from '../constants';

interface Props {
  initial: IconEditorState;
  onSelect: (s: IconEditorState) => void;
}

export function IconSelectorModal({ initial, onSelect }: Props) {
  const { activeModal, setActiveModal } = usePlanner();
  const open = activeModal === 'iconSelector';

  const [color, setColor] = useState(initial.color);
  const [scale, setScale] = useState(initial.scale);
  const [opacity, setOpacity] = useState(initial.opacity);
  const [customUrl, setCustomUrl] = useState(initial.customUrl);
  const [selected, setSelected] = useState<string | null>(initial.selectedIcon);
  const [customIcons, setCustomIcons] = useState<string[]>([]);

  const handleOk = useCallback(() => {
    onSelect({ color, scale, opacity, customUrl, selectedIcon: selected });
    setActiveModal(null);
  }, [color, scale, opacity, customUrl, selected, onSelect, setActiveModal]);

  const handleCancel = useCallback(() => {
    setActiveModal(null);
  }, [setActiveModal]);

  const handleClearCustom = () => {
    setCustomIcons([]);
    if (customUrl.trim() === selected) setSelected(null);
  };

  const allIcons: IconSymbol[] = [...ICON_SYMBOLS, ...customIcons.map((u) => ({ id: u, name: 'custom', isUrl: true, url: u }))];

  // Render an icon either as SVG content or an img from URL
  function renderIcon(sym: IconSymbol): React.ReactNode {
    if (sym.isUrl) {
      return <img src={sym.url} alt={sym.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />;
    }
    return <span dangerouslySetInnerHTML={{ __html: sym.svg ?? '' }} style={{ display: 'block', width: '100%', height: '100%' }} />;
  }

  return (
    <DraggableModal
      id="iconSelector"
      title="Icon & Symbol Selector"
      icon={
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 2v8l6 6" />
        </svg>
      }
      open={open}
      onClose={handleCancel}
      size="md"
      footer={
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          <button className="modal-btn modal-btn-ghost" onClick={() => { setColor('#00e8b4'); setOpacity(100); }} type="button">
            Reset
          </button>
          <button className="modal-btn modal-btn-ghost" onClick={() => { setSelected(null); setCustomUrl(''); handleClearCustom(); }} type="button">
            No Icon
          </button>
          <button className="modal-btn modal-btn-ghost" onClick={handleClearCustom} type="button">
            Clear Custom Icons
          </button>
          <div style={{ flex: '1' }} />
          <button className="modal-btn modal-btn-ghost" onClick={() => alert('Custom icon upload — file picker TBD')} type="button">
            Add Custom Icon…
          </button>
          <button className="modal-btn modal-btn-ghost" onClick={handleCancel} type="button">
            Cancel
          </button>
          <button className="modal-btn modal-btn-primary" onClick={handleOk} type="button">
            OK
          </button>
        </div>
      }
    >
      {/* Top controls: Color, Scale, Opacity, Custom URL */}
      <div className="modal-field">
        <label className="modal-field-label" htmlFor="icon-color">Color</label>
        <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
          <input
            id="icon-color"
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            style={{ width: 36, height: 28, padding: 0, border: '1px solid var(--color-b2)', borderRadius: 'var(--radius-sm)', background: 'transparent', cursor: 'pointer', flexShrink: 0 }}
            aria-label="Icon color"
          />
          <input
            type="text"
            className="modal-input"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            style={{ flex: 1, padding: 'var(--space-1) var(--space-3)', height: '28px' }}
            placeholder="#00e8b4"
            aria-label="Hex color"
          />
        </div>
      </div>

      <div className="modal-field">
        <label className="modal-field-label" htmlFor="icon-scale">Scale</label>
        <input
          id="icon-scale"
          type="number"
          className="modal-input"
          value={scale}
          onChange={(e) => setScale(Math.max(0.1, Math.min(5, parseFloat(e.target.value) || 1)))}
          min={0.1}
          max={5}
          step={0.1}
          style={{ padding: 'var(--space-1) var(--space-3)', height: '28px' }}
          aria-label="Icon scale"
        />
      </div>

      <div className="modal-field">
        <label className="modal-field-label" htmlFor="icon-opacity">Opacity</label>
        <select
          id="icon-opacity"
          className="modal-input"
          value={opacity}
          onChange={(e) => setOpacity(parseInt(e.target.value, 10))}
          style={{ padding: 'var(--space-1) var(--space-3)', height: '28px' }}
          aria-label="Icon opacity"
        >
          {[100, 90, 80, 70, 60, 50, 40, 30, 20, 10].map((v) => (
            <option key={v} value={v}>{v}%</option>
          ))}
        </select>
      </div>

      <div className="modal-field">
        <label className="modal-field-label" htmlFor="icon-url">Custom Icon URL</label>
        <input
          id="icon-url"
          type="url"
          className="modal-input"
          value={customUrl}
          onChange={(e) => setCustomUrl(e.target.value)}
          placeholder="https://example.com/icon.svg"
          style={{ padding: 'var(--space-1) var(--space-3)', height: '28px' }}
          aria-label="Custom icon URL"
        />
      </div>

      {/* Icon grid */}
      <div className="modal-field">
        <label className="modal-field-label">Icon Library</label>
        <div className="icon-grid" role="listbox" aria-label="Select an icon">
          {allIcons.map((sym: IconSymbol) => (
            <button
              key={sym.id}
              className={`icon-item${selected === sym.id ? ' selected' : ''}`}
              onClick={() => setSelected(sym.id)}
              title={sym.name}
              aria-label={sym.name}
              role="option"
              aria-selected={selected === sym.id}
              type="button"
              style={{
                width: Math.round(scale * 24) + 8,
                height: Math.round(scale * 24) + 8,
                color: sym.isUrl ? 'inherit' : `var(--color-${sym.color ?? 'a1'})`,
                opacity: opacity / 100,
              }}
            >
              {renderIcon(sym)}
            </button>
          ))}
        </div>
      </div>
    </DraggableModal>
  );
}
