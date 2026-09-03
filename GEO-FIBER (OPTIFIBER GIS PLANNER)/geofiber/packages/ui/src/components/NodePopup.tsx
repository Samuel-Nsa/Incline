// ═════════════════════════════════════════════
//  GEO-FIBER ui — node inspection card (right panel)
//  Shown when a node is selected/right-clicked. Mirrors
//  fibermap_v3.html's showNodePopup (splitter ratio + delete).
// ═════════════════════════════════════════════
import { usePlanner } from '../store';
import { SPLITTER_RATIOS, type SplitterRatio } from '@geofiber/core';
import { NODE_TYPE_LABEL } from '../constants';

export function NodePopup() {
  const { nodes, edges, selectedId, setSplitterRatio, removeNode, select } = usePlanner();
  const node = nodes.find((n) => n.id === selectedId);
  if (!node) {
    return (
      <div className="node-card">
        <div className="np-t">No node selected</div>
        <div style={{ fontSize: 11, color: 'var(--color-t3)', fontFamily: 'var(--font-mono)' }}>
          Click a node with the Select tool, or right-click it.
        </div>
      </div>
    );
  }
  const conns = edges.filter((e) => e.a === node.id || e.b === node.id).length;
  return (
    <div className="node-card">
      <div className="np-t">{node.label}</div>
      <div className="np-r">
        <span>Type</span>
        <span>{NODE_TYPE_LABEL[node.type]}</span>
      </div>
      <div className="np-r">
        <span>Lat</span>
        <span>{node.lat.toFixed(5)}</span>
      </div>
      <div className="np-r">
        <span>Lng</span>
        <span>{node.lng.toFixed(5)}</span>
      </div>
      <div className="np-r">
        <span>Connections</span>
        <span>{conns}</span>
      </div>
      {node.type === 'splitter' && (
        <div className="np-r">
          <span>Ratio</span>
          <select
            value={node.splitterRatio}
            onChange={(e) => setSplitterRatio(node.id, e.target.value as SplitterRatio)}
          >
            {SPLITTER_RATIOS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      )}
      <button className="np-del" onClick={() => removeNode(node.id)}>
        Delete node
      </button>
      <button
        className="np-del"
        style={{ borderColor: 'var(--color-b2)', color: 'var(--color-t3)', marginTop: 6 }}
        onClick={() => select(null)}
      >
        Close
      </button>
    </div>
  );
}
