// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — App (orchestration)
//  Creates the MapLibre 2D map viewer, owns the @geofiber/map layers,
//  wires store state to rendering, and implements the map-click /
//  drawing / OSM / AI logic ported from fibermap_v3.html.
//
//  Layout: HeaderBar (top) + Collapsible left/right panels +
//  MapLibre viewport + BottomDock + Compass + draggable modals.
// ════════════════════════════════════════════════════════════════════════════
import { useEffect, useRef, useState, useCallback } from 'react';
import maplibre from 'maplibre-gl';
import {
  DEFAULT_CENTER,
  DEFAULT_ZOOM,
} from '@geofiber/map';
import {
  geocode,
  haversine,
  buildGraph,
  dijkstra,
  kruskal,
  calcLoss,
  summarize,
  validate,
  fetchOSM,
  routeOSRM,
  runOptimizer as aiRunOptimizer,
  nlQuery,
  chatReply,
  pingOllama,
  type FiberNode,
  type Placemark,
  type ValidationIssue,
  type NlAction,
  type ImportResult,
} from '@geofiber/core';
import {
  PlannerProvider,
  usePlanner,
  type PlannerActions,
  type ResultView,
  type ResultTab,
  type ChatMsg,
} from './store';
import type { LayerSet } from './components/MapLibreViewport';
import { HeaderBar } from './components/HeaderBar';
import { Toolbar } from './components/Toolbar';
import { ResultsPanel } from './components/ResultsPanel';
import { BottomDock } from './components/BottomDock';
import { MapLibreViewport } from './components/MapLibreViewport';
import { CollapsiblePanel } from './components/CollapsiblePanel';
import { Compass } from './components/Compass';
import { RulerModal } from './components/RulerModal';
import { PlacemarkModal } from './components/PlacemarkModal';
import { MobileBottomTabs } from './components/MobileBottomTabs';
import { MapControls } from './components/MapControls';
import { Toast } from './components/Toast';

function PlannerApp() {
  const store = usePlanner();
  const {
    nodes,
    edges,
    placemarks,
    tool,
    osmOn,
    heatOn,
    selectedId,
    selectedPlacemarkId,
    fiberStartId,
    addNode,
    removeNode,
    removePlacemark,
    addEdge,
    addPlacemark,
    importNetwork,
    clearNetwork,
    select,
    selectPlacemark,
    setFiberStart,
    setHeuristic,
    // ── New state for MapLibre + modern UI ──
    isLeftPanelOpen,
    isRightPanelOpen,
    toggleLeftPanel,
    toggleRightPanel,
    setActiveModal,
  } = store;

  // ── 3D Globe projection & orbit ─────────────────────────────────
  const [projectionKey, setProjectionKey] = useState(0);
  useEffect(() => {
    setProjectionKey((k) => k + 1);
  }, [store.projection]);

  // ── AI availability (local Ollama) ──
  const [aiAvailable, setAiAvailable] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    pingOllama(ctrl.signal).then(setAiAvailable).catch(() => {});
    return () => ctrl.abort();
  }, []);

  // ── MapLibre map + layers (received from MapLibreViewport) ──
  const viewerRef = useRef<maplibre.Map | null>(null);
  const layersRef = useRef<LayerSet | null>(null);
  const coordRef = useRef<HTMLSpanElement | null>(null);

  // ── State refs for use inside event handlers ──
  const stateRef = useRef({ tool, nodes, edges, placemarks, osmOn, selectedId, selectedPlacemarkId, fiberStartId });
  stateRef.current = { tool, nodes, edges, placemarks, osmOn, selectedId, selectedPlacemarkId, fiberStartId };

  // Connection state for fiber drawing
  const connectStart = useRef<FiberNode | null>(null);

  // ── UI state ──
  const [ready, setReady] = useState(false);
  const [init, setInit] = useState(false); // Auto-initialize
  const [bearing, setBearing] = useState(0);
  const [pitch, setPitch] = useState(30);
  const [loader, setLoader] = useState<{ on: boolean; txt: string; sub: string }>({ on: false, txt: '', sub: '' });
  const [snap, setSnap] = useState<{ show: boolean; del: boolean }>({ show: false, del: false });
  const [osmState, setOsmState] = useState<{ cls: string; text: string }>({ cls: '', text: 'OSM idle' });
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'warn' | 'err' | ''; show: boolean }>({ msg: '', type: '', show: false });
  const [highlight, setHighlight] = useState<{ mode: 'path' | 'mst' | null; ids: string[] }>({ mode: null, ids: [] });
  const [result, setResult] = useState<ResultView | null>(null);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [insight, setInsight] = useState('');
  const [tab, setTab] = useState<ResultTab>('results');
  const [nlValue, setNlValue] = useState('');
  const [nlOut, setNlOut] = useState('');
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [chatValue, setChatValue] = useState('');
  const chatRef = useRef<ChatMsg[]>([]);
  chatRef.current = chat;

  const toastTimer = useRef<number | undefined>(undefined);
  const showToast = (msg: string, type: 'ok' | 'warn' | 'err' | '' = '') => {
    setToast({ msg, type, show: true });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast((t) => ({ ...t, show: false })), 2200);
  };

  // ── MapLibre map ready ──────────────────────────────────────
  const handleViewerReady = useCallback((viewer: maplibre.Map, layers: LayerSet) => {
    viewerRef.current = viewer;
    layersRef.current = layers;
    setReady(true);
  }, []);

  // ── Camera heading tracking ──────────────────────────────────
  const handleHeadingChange = useCallback((h: number) => {
    setBearing(h);
  }, []);

  // ── Sync store graph data to MapLibre layers ─────────────────────
  useEffect(() => {
    const layers = layersRef.current;
    if (!layers || !ready) return;
    layers.nodes.setNodes(nodes, selectedId ?? null);
    layers.edges.setData(nodes, edges);
    layers.placemarks.setPlacemarks(placemarks, selectedPlacemarkId ?? null);
  }, [ready, nodes, edges, placemarks, selectedId, selectedPlacemarkId]);

  // ── Apply path/MST highlights to the MapLibre edges layer ────────
  useEffect(() => {
    const layers = layersRef.current;
    if (!layers || !ready) return;
    if (highlight.mode === 'path') {
      layers.edges.setPath(highlight.ids);
    } else if (highlight.mode === 'mst') {
      layers.edges.setMST(highlight.ids);
    } else {
      layers.edges.setNormal();
    }
  }, [ready, highlight]);

  // ── Canvas mouse move (temp line + coordinates) ──────────────
  const handleMouseMove = useCallback((lngLat: { lng: number; lat: number }) => {
    if (coordRef.current) {
      coordRef.current.textContent = `${lngLat.lat.toFixed(4)}, ${lngLat.lng.toFixed(4)}`;
    }
    if (connectStart.current && (stateRef.current.tool === 'fiber' || stateRef.current.tool === 'snap')) {
      layersRef.current?.temp.move([lngLat.lng, lngLat.lat]);
    }
  }, []);

  // ── Click to place node ──────────────────────────────────────
  const handlePlaceNode = useCallback((lat: number, lng: number, toolStr: string) => {
    if (toolStr === 'olt' || toolStr === 'splitter' || toolStr === 'ont' || toolStr === 'jnc') {
      addNode(lat, lng, toolStr);
    } else if (['site', 'landmark', 'reference', 'note'].includes(toolStr)) {
      addPlacemark(lat, lng, toolStr as Placemark['type']);
    }
  }, [addNode, addPlacemark]);

  // ── Node click — ported connect / select / del ───────────────
  function handleMarkerClick(n: FiberNode) {
    const t = stateRef.current.tool;
    if (t === 'del') {
      removeNode(n.id);
      showToast(`${n.label} deleted`, 'warn');
      return;
    }
    if (t === 'fiber' || t === 'snap') {
      if (!connectStart.current) {
        connectStart.current = n;
        setFiberStart(n.id);
        showToast(t === 'snap' ? `Road-snap from ${n.label}…` : `Fiber from ${n.label}…`);
        setSnap({ show: true, del: false });
      } else {
        const a = connectStart.current;
        connectStart.current = null;
        setFiberStart(null);
        setSnap({ show: false, del: false });
        layersRef.current?.temp.hide();
        if (a.id !== n.id) {
          if (t === 'snap') connectRoad(a, n);
          else connectFree(a, n);
        }
      }
      return;
    }
    if (t === 'select') {
      if (stateRef.current.selectedId === n.id) select(null);
      else {
        select(n.id);
        // Open the properties modal
        setActiveModal('placemark');
      }
    }
  }

  // ── Placemark click — select ──
  function handlePlacemarkClick(p: Placemark) {
    const t = stateRef.current.tool;
    if (t === 'del') {
      removePlacemark(p.id);
      showToast(`${p.label} deleted`, 'warn');
      return;
    }
    if (t === 'select') {
      if (stateRef.current.selectedPlacemarkId === p.id) selectPlacemark(null);
      else selectPlacemark(p.id);
    }
  }

  function connectFree(a: FiberNode, b: FiberNode) {
    if (stateRef.current.edges.some((e) => (e.a === a.id && e.b === b.id) || (e.a === b.id && e.b === a.id))) {
      showToast('Already connected', 'warn');
      return;
    }
    const w = haversine(a.lat, a.lng, b.lat, b.lng);
    addEdge(a.id, b.id, w, false);
    showToast(`Fiber ${a.label}↔${b.label}: ${Math.round(w)}m`, 'ok');
  }

  async function connectRoad(a: FiberNode, b: FiberNode) {
    if (stateRef.current.edges.some((e) => (e.a === a.id && e.b === b.id) || (e.a === b.id && e.b === a.id))) {
      showToast('Already connected', 'warn');
      return;
    }
    setLoader({ on: true, txt: 'Routing via OSRM…', sub: 'Road-snapped fiber' });
    try {
      const r = await routeOSRM(a, b);
      if (!r) {
        connectFree(a, b);
        showToast('Road route failed — using direct', 'warn');
        return;
      }
      addEdge(a.id, b.id, r.distance, true, r.coords);
      showToast(`Road fiber ${a.label}↔${b.label}: ${Math.round(r.distance)}m`, 'ok');
    } catch {
      connectFree(a, b);
      showToast('OSRM unavailable — direct route used', 'warn');
    } finally {
      setLoader({ on: false, txt: '', sub: '' });
    }
  }

  // ── Analysis algorithms ─────────────────────────────
  function pathEdgeIds(path: string[]): string[] {
    const es = stateRef.current.edges;
    const ids: string[] = [];
    for (let i = 0; i < path.length - 1; i++) {
      const e = es.find((x) => (x.a === path[i] && x.b === path[i + 1]) || (x.a === path[i + 1] && x.b === path[i]));
      if (e) ids.push(e.id);
    }
    return ids;
  }

  function runDijkstra() {
    const { nodes: ns, edges: es } = stateRef.current;
    if (ns.length < 2 || es.length === 0) {
      showToast('Need ≥2 connected nodes', 'warn');
      return;
    }
    const g = buildGraph(ns, es);
    const src = ns.find((n) => n.type === 'olt') ?? ns[0];
    const sel = stateRef.current.selectedId;
    const dst = sel && sel !== src.id ? ns.find((n) => n.id === sel) ?? ns[ns.length - 1] : ns[ns.length - 1];
    const res = dijkstra(g, src.id, dst.id, ns.map((n) => n.id));
    if (!res) {
      showToast('No path found', 'err');
      return;
    }
    setHighlight({ mode: 'path', ids: pathEdgeIds(res.path) });
    const labels = res.path.map((id) => ns.find((n) => n.id === id)?.label ?? id);
    const loss = calcLoss(res.dist);
    setResult({ type: 'dijkstra', data: { from: src.label, to: dst.label, dist: Math.round(res.dist), hops: res.path.length - 1, path: labels, loss } });
    setTab('results');
    showToast(`Path: ${Math.round(res.dist)}m, ${res.path.length - 1} hops`, 'ok');
  }

  function runMST() {
    const { nodes: ns, edges: es } = stateRef.current;
    if (ns.length < 2 || es.length === 0) {
      showToast('Need ≥2 connected nodes', 'warn');
      return;
    }
    const mst = kruskal(ns, es);
    setHighlight({ mode: 'mst', ids: mst.map((e) => e.id) });
    const total = mst.reduce((s, e) => s + e.w, 0);
    setResult({ type: 'mst', data: { edges: mst.length, total: Math.round(total), pruned: es.length - mst.length } });
    setTab('results');
    showToast(`MST: ${mst.length} edges, ${Math.round(total)}m`, 'ok');
  }

  function runAnalysis() {
    const { nodes: ns, edges: es } = stateRef.current;
    setResult({ type: 'analysis', data: { ...summarize(ns, es) } });
    setTab('results');
  }

  function runValidation() {
    const { nodes: ns, edges: es } = stateRef.current;
    setIssues(validate(ns, es));
  }

  function clearHighlight() {
    setHighlight({ mode: null, ids: [] });
    // Also clear on the MapLibre edges layer
    layersRef.current?.edges.setNormal();
  }

  // ── Map navigation (compass + zoom) ──────────────────────────
  function rotateMap(b: number) {
    const v = viewerRef.current;
    if (!v) return;
    v.rotateTo(b, { duration: 500 });
  }
  function zoomIn() {
    const v = viewerRef.current;
    if (!v) return;
    v.zoomIn({ duration: 300 });
  }
  function zoomOut() {
    const v = viewerRef.current;
    if (!v) return;
    v.zoomOut({ duration: 300 });
  }
  function resetNorth() {
    const v = viewerRef.current;
    if (!v) return;
    v.rotateTo(0, { duration: 500 });
  }
  function resetView() {
    const v = viewerRef.current;
    if (!v) return;
    v.flyTo({
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      bearing: 0,
      pitch: 0,
      duration: 700,
    });
  }

  function handlePitchChange(p: number) {
    setPitch(p);
    const v = viewerRef.current;
    if (!v) return;
    v.easeTo({ pitch: p, duration: 300 });
  }

  function handleProjectionToggle() {
    store.setProjection(store.projection === 'globe' ? 'mercator' : 'globe');
  }

  function handleOrbitToggle() {
    store.setOrbitMode(!store.orbitMode);
  }

  // ── Modal state ──
  const [modal, setModal] = useState<null | 'about' | 'help'>(null);

  // ── OSM fetch (MapLibre camera bounds) ─────────────────────────
  async function fetchOsm() {
    const viewer = viewerRef.current;
    const osmLayer = layersRef.current?.osm;
    if (!viewer || !osmLayer) return;
    const bounds = viewer.getBounds();
    if (!bounds) return;
    const bbox = {
      s: bounds.getSouth(),
      w: bounds.getWest(),
      n: bounds.getNorth(),
      e: bounds.getEast(),
    };
    const on = stateRef.current.osmOn;
    setOsmState({ cls: 'ld', text: 'Querying Overpass API…' });
    setLoader({ on: true, txt: 'Fetching OSM data…', sub: 'Parsing vector elements' });
    try {
      const f = await fetchOSM(bbox, on);
      osmLayer.render(f);
      (['roads', 'buildings', 'poles', 'duct'] as const).forEach((c) => osmLayer.setVisible(c, on[c]));
      setOsmState({ cls: 'act', text: `${f.count} elements loaded` });
      showToast(`${f.count} OSM elements rendered`, 'ok');
    } catch {
      setOsmState({ cls: 'err', text: 'Fetch failed' });
      showToast('Overpass query failed', 'err');
    } finally {
      setLoader({ on: false, txt: '', sub: '' });
    }
  }

  // ── Geocode (Nominatim) → fly to ────────────────────────────
  async function onGeocode(q: string) {
    const query = q.trim();
    if (!query) return;
    try {
      const r = await geocode(query);
      if (r && viewerRef.current) {
        viewerRef.current.flyTo({
          center: [r.lng, r.lat],
          zoom: 16,
          duration: 1000,
        });
        showToast('→ ' + r.displayName.split(',')[0], 'ok');
      } else {
        showToast('Location not found', 'warn');
      }
    } catch {
      showToast('Geocoder error', 'err');
    }
  }

  // ── Clear OSM overlays ──────────────────────────────────────
  function clearOSM() {
    layersRef.current?.osm.clear();
    setOsmState({ cls: '', text: 'OSM cleared' });
    showToast('OSM layers cleared');
  }

  // ── AI: optimizer / NL agent / chat ─────────────────────────
  async function runOptimizer() {
    if (!aiAvailable) {
      showToast('AI unavailable — Ollama not reachable', 'warn');
      return;
    }
    const { nodes: ns, edges: es } = stateRef.current;
    if (ns.length === 0) {
      showToast('Add nodes first', 'warn');
      return;
    }
    setLoader({ on: true, txt: 'Running topology analysis…', sub: '' });
    const r = await aiRunOptimizer(ns, es);
    setLoader({ on: false, txt: '', sub: '' });
    if (!r) {
      setInsight('Unable to reach AI optimizer — is Ollama running with the model pulled?');
      showToast('AI optimizer failed', 'err');
      return;
    }
    setHeuristic(parseFloat(r.score) || 0);
    setInsight(r.insight);
    showToast(`Heuristic ${r.score}`);
  }

  async function onNl() {
    const q = nlValue.trim();
    if (!q) return;
    setNlValue('');
    if (!aiAvailable) {
      setNlOut('→ AI unavailable — Ollama not reachable');
      return;
    }
    setNlOut('Processing query…');
    const { nodes: ns, edges: es } = stateRef.current;
    const r = await nlQuery(q, ns, es);
    if (!r) {
      setNlOut('→ Agent unavailable');
      return;
    }
    setNlOut(`→ ${r.status}`);
    if (r.action) dispatchAction(r.action);
  }

  function dispatchAction(act: NlAction) {
    if (!act) return;
    switch (act.action) {
      case 'fetch_osm':
        fetchOsm();
        break;
      case 'run_algorithm':
        if (act.algo === 'dijkstra') runDijkstra();
        else if (act.algo === 'mst') runMST();
        else if (act.algo === 'analysis') runAnalysis();
        break;
      case 'validate':
        setTab('validate');
        runValidation();
        break;
      case 'optimize':
        runOptimizer();
        break;
      case 'clear_paths':
        clearHighlight();
        break;
      case 'info':
        if (act.message) setInsight(act.message);
        break;
    }
  }

  async function onSendChat() {
    const txt = chatValue.trim();
    if (!txt) return;
    setChatValue('');
    const history: ChatMsg[] = [...chatRef.current, { role: 'u', text: txt }];
    setChat([...history, { role: 'a', text: '__typing__' }]);
    if (!aiAvailable) {
      setChat([...history, { role: 'a', text: 'AI unavailable — Ollama not reachable. Start `ollama serve` and pull a model.' }]);
      return;
    }
    const reply = await chatReply(
      history.map((m) => ({ role: m.role === 'u' ? 'user' : 'assistant', content: m.text })),
      stateRef.current.nodes,
      stateRef.current.edges,
    );
    const base = chatRef.current;
    const cleaned = base.filter((m) => m.text !== '__typing__').concat({ role: 'a', text: reply ?? 'No response.' });
    setChat(cleaned);
  }

  // ── Import / file handling ─────────────────────────
  const actions_onImport = useCallback(
    (data: ImportResult) => {
      importNetwork(data);
      showToast(
        `Imported ${data.nodes.length} nodes, ${data.edges.length} edges, ${data.placemarks.length} placemarks`,
        'ok',
      );
    },
    [importNetwork],
  );

  const showImportWarnings = useCallback((warnings: string[]) => {
    if (warnings.length === 1) showToast(warnings[0], 'warn');
    else showToast(`${warnings.length} import warning(s)`, 'warn');
  }, []);

  // ── Live node / link counts ─────────────────────────
  // (handled via store summary)

  // ── The planner actions bag passed to components ──
  const actions: PlannerActions = {
    onFetchOsm: fetchOsm,
    osmCls: osmState.cls,
    osmTxt: osmState.text,
    nlValue,
    setNlValue,
    onNl,
    nlOut,
    onRunDijkstra: runDijkstra,
    onRunMST: runMST,
    onRunAnalysis: runAnalysis,
    onValidate: () => {
      runValidation();
      setTab('validate');
    },
    onClearPaths: clearHighlight,
    onClearAll: () => {
      clearNetwork();
      clearHighlight();
      setResult(null);
      setIssues([]);
      showToast('Network cleared', 'warn');
    },
    onGeocode,
    onClearOsm: clearOSM,
    onRerun: runOptimizer,
    onZoomIn: zoomIn,
    onZoomOut: zoomOut,
    onResetNorth: resetNorth,
    onResetView: resetView,
    bearing,
    onAbout: () => setModal('about'),
    onHelp: () => setModal('help'),
    aiAvailable: aiAvailable,
    tab,
    setTab,
    result,
    issues,
    insight,
    onSendChat,
    chat,
    chatValue,
    setChatValue,
    onImport: actions_onImport,
    showImportWarnings,
    // 3D Globe
    projection: store.projection,
    setProjection: store.setProjection,
    orbitMode: store.orbitMode,
    setOrbitMode: store.setOrbitMode,
    // Mobile tabs
    mobileTab: store.mobileTab,
    setMobileTab: store.setMobileTab,
  };

  // The selected node/placemark for the properties modal
  const selNode = nodes.find((n) => n.id === selectedId) ?? null;
  const selPlacemark = placemarks.find((p) => p.id === selectedPlacemarkId) ?? null;

  return (
    <div className="app">
      {/* Top Application Bar (brand + menu + status) */}
      <HeaderBar
        nodeCount={nodes.length}
        edgeCount={edges.length}
        sessionId={store.sessionId}
        aiAvailable={aiAvailable}
        actions={actions}
      />

      {/* Main layout: left panel + viewport + right panel */}
      <div className="layout-main">
        {/* Collapsible Left Panel (Toolbox & Layers) */}
        <CollapsiblePanel
          side="left"
          open={isLeftPanelOpen}
          onToggle={toggleLeftPanel}
          label="Tools and layers"
        >
          <Toolbar actions={actions} />
        </CollapsiblePanel>

        {/* Main Viewport (MapLibre 2D Map) */}
        <div className="viewport">
          {!ready && init ? (
            <div className="init-screen">
              <div className="init-ico">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                </svg>
              </div>
              <div className="init-title">GEO-FIBER</div>
              <div className="init-sub">OptiFiber GIS Planner — MapLibre 3D Globe</div>
              <button className="init-btn" onClick={() => setInit(false)}>
                Initialize map
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          ) : (
            /* MapLibre Viewport - only render after init to ensure proper container sizing */
            <MapLibreViewport
            key={projectionKey}
            isLeftPanelOpen={isLeftPanelOpen}
            isRightPanelOpen={isRightPanelOpen}
            onViewerReady={handleViewerReady}
            onHeadingChange={handleHeadingChange}
            onPlaceNode={handlePlaceNode}
            onNodeClick={handleMarkerClick}
            onPlacemarkClick={handlePlacemarkClick}
            onMouseMove={handleMouseMove}
            tool={tool}
            fiberStartId={fiberStartId}
            enable3D={true}
            pitch={30}
          />
          )}

          {/* Floating Map Control Stack (top-right) */}
          <MapControls />

          {/* Loader overlay */}
          <div className={`map-loader${loader.on ? ' show' : ''}`}>
            <div className="spin" />
            <div className="ltxt">{loader.txt}</div>
            <div className="lsub">{loader.sub}</div>
          </div>

          {/* Snap badge */}
          <div className={`snap-badge${snap.show ? ' show' : ''}${snap.del ? ' del-badge' : ''}`}>
            {snap.del ? 'Delete mode — click a node' : 'Click destination node…'}
          </div>

          {/* Heatmap legend */}
          <div className={`hlgd${heatOn ? ' show' : ''}`}>
            <div className="hlg-label">COVERAGE DENSITY</div>
            <div className="hlg-bar" />
            <div className="hlg-row">
              <span>Low</span>
              <span>High</span>
            </div>
          </div>

          {/* Coordinate display (bottom-left) */}
          <div className="coord-display">
            <span className="coord-val" ref={coordRef}>—, —</span>
            <span className="coord-status">
              <span className="coord-status-dot" />
              <span>MapLibre</span>
            </span>
          </div>

          {/* Google-Earth-style nav cluster (compass + zoom + pitch + 3D/2D) */}
          <Compass
            bearing={bearing}
            pitch={pitch}
            onRotate={rotateMap}
            onResetNorth={resetNorth}
            onZoomIn={zoomIn}
            onZoomOut={zoomOut}
            onPitchChange={handlePitchChange}
            projection={store.projection}
            onProjectionToggle={handleProjectionToggle}
            orbitMode={store.orbitMode}
            onOrbitToggle={handleOrbitToggle}
          />
        </div>

        {/* Collapsible Right Panel (Telemetry & AI Insights) */}
        <CollapsiblePanel
          side="right"
          open={isRightPanelOpen}
          onToggle={toggleRightPanel}
          label="Results and analysis"
        >
          <ResultsPanel actions={actions} />
        </CollapsiblePanel>
      </div>

      {/* Bottom Dock (floating action bar) */}
      <BottomDock actions={actions} />

      {/* Mobile Bottom Tab Navigation (hidden on desktop) */}
      <MobileBottomTabs />

      {/* Draggable Modals */}
      <RulerModal
        onSave={() => {
          showToast('Measurement saved', 'ok');
        }}
        onClear={() => {
          layersRef.current?.edges.setNormal();
        }}
      />

      <PlacemarkModal
        node={selNode}
        placemark={selPlacemark}
        onClose={() => setActiveModal(null)}
        onSave={() => {
          showToast('Properties saved', 'ok');
          setActiveModal(null);
        }}
      />

      {/* About / Help dialogs */}
      {modal && (
        <div className="modal-scrim" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <span className="modal-title">
                {modal === 'about' ? 'About GEO-FIBER' : 'Keyboard & Tools'}
              </span>
              <button className="modal-x" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {modal === 'about' ? (
                <>
                  <p><strong>GEO-FIBER — OptiFiber Network Planner</strong> v1.0</p>
                  <p>A free, open fiber-network planning app for FTTH / GPON design.
                  Place OLT / splitter / ONT / junction nodes on a MapLibre 2D map,
                  draw direct or road-snapped fiber, optimize with Dijkstra & Kruskal,
                  and compute optical-loss budgets and ₦ cost estimates.</p>
                  <p style={{ color: 'var(--color-t3)' }}>Basemap © OpenStreetMap contributors.</p>
                </>
              ) : (
                <ul className="help-list">
                  <li><b>Place nodes</b> — pick a node tool, then click the map.</li>
                  <li><b>Draw fiber</b> — click source node → destination node.</li>
                  <li><b>Select / Delete</b> — click a node; delete removes it and its links.</li>
                  <li><b>Compass</b> — drag to rotate the map, click to reset north.</li>
                  <li><b>View menu</b> — toggle OSM layers, heatmap, zoom, reset view.</li>
                  <li><b>Tools menu</b> — run Dijkstra, Kruskal, Analysis, Validate, OSM fetch.</li>
                  <li><b>AI</b> — runs on your local Ollama server (default <code>http://localhost:11434</code>). Set <code>VITE_OLLAMA_MODEL</code> to choose the model.</li>
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      <Toast message={toast.msg} type={toast.type} show={toast.show} />
    </div>
  );
}

export function App() {
  return (
    <PlannerProvider>
      <PlannerApp />
    </PlannerProvider>
  );
}
