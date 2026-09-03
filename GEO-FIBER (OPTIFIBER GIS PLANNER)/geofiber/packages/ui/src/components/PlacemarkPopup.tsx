// ═════════════════════════════════════════════
//  GEO-FIBER ui — placemark inspection card (right panel)
//  Shown when a placemark is selected. Mirrors NodePopup but
//  for standalone annotations (site, landmark, reference, note).
// ═════════════════════════════════════════════
import { useState } from 'react';
import { usePlanner } from '../store';
import { PLACEMARK_TYPE_LABEL } from '../constants';

export function PlacemarkPopup() {
  const { placemarks, selectedPlacemarkId, updatePlacemark, removePlacemark, selectPlacemark } =
    usePlanner();
  const placemark = placemarks.find((p) => p.id === selectedPlacemarkId);
  const [editLabel, setEditLabel] = useState('');

  if (!placemark) {
    return (
      <div className="node-card">
        <div className="np-t">No placemark selected</div>
        <div style={{ fontSize: 11, color: 'var(--color-t3)', fontFamily: 'var(--font-mono)' }}>
          Click a placemark with the Select tool, or right-click it.
        </div>
      </div>
    );
  }

  return (
    <div className="node-card">
      <div className="np-t">
        <input
          className="pm-label-inp"
          value={editLabel || placemark.label}
          onChange={(e) => {
            setEditLabel(e.target.value);
            updatePlacemark(placemark.id, { label: e.target.value });
          }}
          onFocus={() => setEditLabel(placemark.label)}
          onBlur={() => setEditLabel('')}
          placeholder="Label"
        />
      </div>
      <div className="np-r">
        <span>Type</span>
        <span>{PLACEMARK_TYPE_LABEL[placemark.type]}</span>
      </div>
      <div className="np-r">
        <span>Lat</span>
        <span>{placemark.lat.toFixed(5)}</span>
      </div>
      <div className="np-r">
        <span>Lng</span>
        <span>{placemark.lng.toFixed(5)}</span>
      </div>
      <button className="np-del" onClick={() => removePlacemark(placemark.id)}>
        Delete placemark
      </button>
      <button
        className="np-del"
        style={{ borderColor: 'var(--color-b2)', color: 'var(--color-t3)', marginTop: 6 }}
        onClick={() => selectPlacemark(null)}
      >
        Close
      </button>
    </div>
  );
}
