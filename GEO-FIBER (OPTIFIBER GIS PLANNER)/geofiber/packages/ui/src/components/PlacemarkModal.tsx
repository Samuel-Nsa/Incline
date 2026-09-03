// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Node & Placemark Properties Modal
//  Draggable dialog to configure a placed network node or placemark.
//  Shows name, icon selector button, lat/lng inputs + a tabbed interface
//  (Description / Style Color / View / Altitude).
// ════════════════════════════════════════════════════════════════════════════
import { useState, useEffect, useCallback } from 'react';
import { usePlanner, type EditingPlacemark, type IconEditorState } from '../store';
import { DraggableModal } from './DraggableModal';
import { NODE_TYPE_LABEL, PLACEMARK_TYPE_LABEL } from '../constants';
import { IconSelectorModal } from './IconSelectorModal';
import { FiberNode, Placemark } from '@geofiber/core';

interface Props {
  /** Currently selected node/placemark (null = no selection → modal closed). */
  node: FiberNode | null;
  placemark: Placemark | null;
  onClose: () => void;
  onSave: () => void;
}

const DEFAULT_ICON: IconEditorState = {
  color: '#5b7fff',
  scale: 1,
  opacity: 100,
  customUrl: '',
  selectedIcon: null,
};

type Tab = 'description' | 'style' | 'view' | 'altitude';

export function PlacemarkModal({ node, placemark, onClose, onSave }: Props) {
  const {
    activeModal,
    setActiveModal,
    setEditingPlacemark,
    updateNode,
    updatePlacemark,
  } = usePlanner();

  const open = activeModal === 'placemark';

  // Local form state — synced from the node/placemark when the modal opens
  const [name, setName] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [description, setDescription] = useState('');
  const [iconState, setIconState] = useState<IconEditorState>(DEFAULT_ICON);
  const [altitude, setAltitude] = useState('');
  const [tab, setTab] = useState<Tab>('description');

  // When the modal opens, hydrate from the selected node/placemark
  useEffect(() => {
    if (!open) return;
    if (node) {
      setName(node.label);
      setLat(node.lat.toFixed(6));
      setLng(node.lng.toFixed(6));
      setDescription('');
      const color = node.type === 'olt' ? '#f5a623' :
                    node.type === 'splitter' ? '#5b7fff' :
                    node.type === 'ont' ? '#22d67a' : '#c084fc';
      setIconState({ ...DEFAULT_ICON, color });
      setAltitude('0');
    } else if (placemark) {
      setName(placemark.label);
      setLat(placemark.lat.toFixed(6));
      setLng(placemark.lng.toFixed(6));
      setDescription('');
      setIconState({ ...DEFAULT_ICON });
      setAltitude('0');
    }
  }, [open, node, placemark]);

  // Also sync to the store's editingPlacemark so IconSelectorModal can read it
  useEffect(() => {
    if (!open) return;
    setEditingPlacemark({
      nodeId: node?.id,
      placemarkId: placemark?.id,
      description,
      icon: iconState,
    } as EditingPlacemark);
  }, [open, node, placemark, description, iconState, setEditingPlacemark]);

  const handleSave = useCallback(() => {
    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);
    if (isNaN(latNum) || isNaN(lngNum)) {
      setActiveModal(null);
      return;
    }
    // Persist edits back to core state
    if (node) {
      updateNode(node.id, { label: name, lat: latNum, lng: lngNum });
    } else if (placemark) {
      updatePlacemark(placemark.id, { label: name, lat: latNum, lng: lngNum });
    }
    onSave?.();
    setActiveModal(null);
  }, [name, lat, lng, node, placemark, updateNode, updatePlacemark, onSave, setActiveModal]);

  const handleIconSelect = useCallback((s: IconEditorState) => {
    setIconState(s);
    setActiveModal('iconSelector');
  }, [setActiveModal]);

  const handleClose = useCallback(() => {
    setActiveModal(null);
    onClose?.();
  }, [setActiveModal, onClose]);

  const getTitle = () => {
    if (node) return `Node Properties — ${NODE_TYPE_LABEL[node.type]}`;
    if (placemark) return `Placemark Properties — ${PLACEMARK_TYPE_LABEL[placemark.type]}`;
    return 'Properties';
  };

  const isNodeType = !!node;
  const isPlacemarkType = !!placemark;

  return (
    <>
      <DraggableModal
        id="placemark"
        title={getTitle()}
        icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
        }
        open={open}
        onClose={handleClose}
        size="lg"
        footer={
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button className="modal-btn modal-btn-ghost" onClick={handleClose} type="button">
              Cancel
            </button>
            <button className="modal-btn modal-btn-primary" onClick={handleSave} type="button">
              Apply
            </button>
          </div>
        }
      >
        {/* Top section: Name, Icon button, Lat/Lng */}
        <div className="modal-field">
          <label className="modal-field-label" htmlFor="placemark-name">Name</label>
          <input
            id="placemark-name"
            type="text"
            className="modal-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Node label"
          />
        </div>

        <div className="modal-field">
          <label className="modal-field-label">Icon</label>
          <button
            onClick={() => handleIconSelect(iconState)}
            className="modal-btn"
            type="button"
            title="Change icon"
            style={{
              width: '48px',
              height: '48px',
              padding: 0,
              borderRadius: 'var(--radius-lg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: iconState.color,
              transform: `scale(${iconState.scale})`,
              opacity: iconState.opacity / 100,
            }}
            aria-label="Change icon"
          >
            {/* Default pin icon — SVG inline */}
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </button>
        </div>

        <div className="modal-field" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
          <div>
            <label className="modal-field-label" htmlFor="placemark-lat">Latitude</label>
            <input
              id="placemark-lat"
              type="number"
              className="modal-input"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="lat"
              step={0.000001}
            />
          </div>
          <div>
            <label className="modal-field-label" htmlFor="placemark-lng">Longitude</label>
            <input
              id="placemark-lng"
              type="number"
              className="modal-input"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="lng"
              step={0.000001}
            />
          </div>
        </div>

        {/* Tabbed interface */}
        <div className="modal-tabs" role="tablist" aria-label="Properties tabs">
          <button
            className={`modal-tab${tab === 'description' ? ' on' : ''}`}
            onClick={() => setTab('description')}
            role="tab"
            type="button"
          >Description</button>
          <button
            className={`modal-tab${tab === 'style' ? ' on' : ''}`}
            onClick={() => setTab('style')}
            role="tab"
            type="button"
          >Style</button>
          <button
            className={`modal-tab${tab === 'view' ? ' on' : ''}`}
            onClick={() => setTab('view')}
            role="tab"
            type="button"
          >View</button>
          <button
            className={`modal-tab${tab === 'altitude' ? ' on' : ''}`}
            onClick={() => setTab('altitude')}
            role="tab"
            type="button"
          >Altitude</button>
        </div>

        {/* Tab content panels */}
        <div className="modal-tab-content">
          {tab === 'description' && (
            <>
              <textarea
                className="rich-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter a description, notes, or reference links..."
                rows={5}
              />
              <div className="rich-toolbar" role="toolbar" aria-label="Description formatting">
                <button title="Add link" type="button" aria-label="Add link"
                  onClick={() => setDescription(d => d + '[link](https://)')}>🔗</button>
                <button title="Add image" type="button" aria-label="Add image"
                  onClick={() => setDescription(d => d + '![img](https://)')}>🖼</button>
                <button title="Bold" type="button" aria-label="Bold"
                  onClick={() => setDescription(d => d + '**text**')}>**B**</button>
                <button title="Italic" type="button" aria-label="Italic"
                  onClick={() => setDescription(d => d + '*text*')}>*I*</button>
              </div>
            </>
          )}

          {tab === 'style' && (
            <div className="modal-field">
              <label className="modal-field-label" htmlFor="placemark-color">Style Color</label>
              <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                <input
                  id="placemark-color"
                  type="color"
                  value={iconState.color}
                  onChange={(e) => setIconState({ ...iconState, color: e.target.value })}
                  style={{ width: 36, height: 28, padding: 0, border: '1px solid var(--color-b2)', borderRadius: 'var(--radius-sm)', background: 'transparent', cursor: 'pointer' }}
                  aria-label="Style color"
                />
                <input
                  type="text"
                  className="modal-input"
                  value={iconState.color}
                  onChange={(e) => setIconState({ ...iconState, color: e.target.value })}
                  style={{ flex: 1 }}
                  placeholder="#5b7fff"
                />
              </div>
            </div>
          )}

          {tab === 'view' && (
            <div className="modal-field">
              <label className="modal-field-label" htmlFor="placemark-scale">Scale</label>
              <input
                id="placemark-scale"
                type="number"
                className="modal-input"
                value={iconState.scale}
                onChange={(e) => setIconState({ ...iconState, scale: Math.max(0.1, Math.min(5, parseFloat(e.target.value) || 1)) })}
                min={0.1}
                max={5}
                step={0.1}
              />
              <div className="modal-field" style={{ marginTop: 'var(--space-3)' }}>
                <label className="modal-field-label" htmlFor="placemark-opacity">Opacity</label>
                <select
                  id="placemark-opacity"
                  className="modal-input"
                  value={iconState.opacity}
                  onChange={(e) => setIconState({ ...iconState, opacity: parseInt(e.target.value, 10) })}
                  style={{ padding: 'var(--space-1) var(--space-3)', height: '28px' }}
                >
                  {[100, 90, 80, 70, 60, 50, 40, 30, 20, 10].map((v) => (
                    <option key={v} value={v}>{v}%</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {tab === 'altitude' && (
            <div className="modal-field">
              <label className="modal-field-label" htmlFor="placemark-alt">Altitude (m)</label>
              <input
                id="placemark-alt"
                type="number"
                className="modal-input"
                value={altitude}
                onChange={(e) => setAltitude(e.target.value)}
                placeholder="0"
                step={1}
              />
              <div className="modal-field" style={{ marginTop: 'var(--space-3)', fontSize: '0.625rem', color: 'var(--color-t3)', fontFamily: 'var(--font-mono)' }}>
                {isNodeType && node && (
                  <p style={{ marginBottom: 'var(--space-1)' }}>Node type: <strong style={{ color: 'var(--color-t1)' }}>{NODE_TYPE_LABEL[node.type]}</strong></p>
                )}
                {isPlacemarkType && placemark && (
                  <p style={{ marginBottom: 'var(--space-1)' }}>Placemark type: <strong style={{ color: 'var(--color-t1)' }}>{PLACEMARK_TYPE_LABEL[placemark.type]}</strong></p>
                )}
                <p>Altitude sets the height above the 3D globe surface. Use 0 for ground-clamped features.</p>
              </div>
            </div>
          )}
        </div>
      </DraggableModal>

      {/* Icon Selector Modal (secondary, triggered from this modal) */}
      <IconSelectorModal
        initial={iconState}
        onSelect={(s) => {
          setIconState(s);
          // Return to this modal
          setTimeout(() => setActiveModal('placemark'), 0);
        }}
      />
    </>
  );
}
