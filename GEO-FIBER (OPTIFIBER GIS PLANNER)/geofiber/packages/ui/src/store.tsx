// ═══════════════════════════════════════════════
//  GEO-FIBER ui — planner state store (React context)
//  Holds the editable network + tool/OSM state and exposes
//  small mutators. Orchestration (map-click logic) lives in App.
//
//  Extended for MapLibre 2D + collapsible panels + draggable modals:
//    • isLeftPanelOpen / isRightPanelOpen — smooth slide transitions
//    • activeModal — controls which draggable modal is open
//    • overtureToggles — Overture Maps vector dataset streaming
//    • measurement — Ruler tool live state
//    • editingNode / editingPlacemark — modal-bound placemark editor
// ═══════════════════════════════════════════════
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  FiberNode,
  FiberEdge,
  Placemark,
  PlacemarkType,
  Tool,
  NodeType,
  SplitterRatio,
  OsmToggles,
} from '@geofiber/core';
import { makeLabel, makePlacemarkLabel, DEFAULT_OSM_TOGGLES, makeSessionId } from '@geofiber/core';
import { summarize, constraintBars, type NetworkSummary, type ValidationIssue, type ImportResult } from '@geofiber/core';

// ═══ UI-only view types (owned by the App, passed to components) ═══
export type ResultTab = 'results' | 'validate' | 'node' | 'placemark' | 'chat';

export interface ResultView {
  type: 'dijkstra' | 'mst' | 'analysis';
  // loosely-typed payload; components render per-type
  data: Record<string, unknown>;
}

export interface ChatMsg {
  role: 'u' | 'a';
  text: string;
}

/** Which draggable modal (if any) is currently open. */
export type ActiveModal = 'ruler' | 'placemark' | 'iconSelector' | null;

export type ProjectionMode = 'globe' | 'mercator';

export type MobileTab = 'map' | 'detour' | 'log' | 'ai' | 'report';

/** Measurement units for the Ruler modal. */
export type MeasureUnit = 'meters' | 'kilometers' | 'feet' | 'miles';

/** Ruler tool tab selection. */
export type MeasureMode = 'line' | 'path' | 'polygon' | 'circle' | '3dpath' | '3dpolygon';

/** Live measurement result shown in the Ruler modal. */
export interface MeasurementState {
  mapLength: number; // metres on the 2D map projection
  groundLength: number; // true 3D ground distance
  heading: number; // degrees
}

/** Icon editor state shared between PlacemarkModal and IconSelectorModal. */
export interface IconEditorState {
  color: string;
  scale: number;
  opacity: number; // 0-100
  customUrl: string;
  selectedIcon: string | null;
}

/** Overture Maps vector dataset toggles. */
export interface OvertureToggles {
  buildings: boolean;
  roads: boolean;
  places: boolean;
  base: boolean;
}

/** Placemark being edited in the modal (null when closed). */
export interface EditingPlacemark {
  nodeId?: string;
  placemarkId?: string;
  description: string;
  icon: IconEditorState;
}

export interface PlannerActions {
  onFetchOsm: () => void;
  osmCls: string;
  osmTxt: string;
  nlValue: string;
  setNlValue: (v: string) => void;
  onNl: () => void;
  nlOut: string;
  onRunDijkstra: () => void;
  onRunMST: () => void;
  onRunAnalysis: () => void;
  onValidate: () => void;
  onClearPaths: () => void;
  onClearAll: () => void;
  onGeocode: (query: string) => void;
  onClearOsm: () => void;
  onRerun: () => void;
  // map navigation controls (wired from App's map instance)
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetNorth: () => void;
  onResetView: () => void;
  bearing: number;
  onAbout: () => void;
  onHelp: () => void;
  aiAvailable: boolean;
  tab: ResultTab;
  setTab: (t: ResultTab) => void;
  result: ResultView | null;
  issues: ValidationIssue[];
  insight: string;
  onSendChat: () => void;
  chat: ChatMsg[];
  chatValue: string;
  setChatValue: (v: string) => void;
  /** Replace the network with parsed import data. */
  onImport: (data: ImportResult) => void;
  /** Surface import warnings to the user. */
  showImportWarnings: (warnings: string[]) => void;
  // 3D Globe controls
  projection: ProjectionMode;
  setProjection: (p: ProjectionMode) => void;
  orbitMode: boolean;
  setOrbitMode: (v: boolean) => void;
  // Mobile bottom tabs
  mobileTab: MobileTab;
  setMobileTab: (t: MobileTab) => void;
}

export interface PlannerContext {
  nodes: FiberNode[];
  edges: FiberEdge[];
  placemarks: Placemark[];
  tool: Tool;
  osmOn: OsmToggles;
  heatOn: boolean;
  distFilter: number; // max edge length in metres; 0 = any
  cableTag: 'all' | 'single' | 'multi' | 'micro';
  sessionId: string;
  selectedId: string | null;
  selectedPlacemarkId: string | null;
  fiberStartId: string | null;
  summary: NetworkSummary;
  constraints: ReturnType<typeof constraintBars>;
  heuristic: number;
  setHeuristic: (v: number) => void;
  setTool: (t: Tool) => void;
  addNode: (lat: number, lng: number, type: NodeType) => FiberNode;
  removeNode: (id: string) => void;
  updateNode: (id: string, patch: Partial<FiberNode>) => void;
  addPlacemark: (lat: number, lng: number, type: PlacemarkType) => Placemark;
  removePlacemark: (id: string) => void;
  updatePlacemark: (id: string, patch: Partial<Placemark>) => void;
  addEdge: (a: string, b: string, w: number, snapped: boolean, coords?: [number, number][]) => void;
  importNetwork: (data: ImportResult) => void;
  clearNetwork: () => void;
  toggleOsm: (cat: keyof OsmToggles) => void;
  toggleHeat: () => void;
  setDistFilter: (m: number) => void;
  setCableTag: (t: 'all' | 'single' | 'multi' | 'micro') => void;
  select: (id: string | null) => void;
  selectPlacemark: (id: string | null) => void;
  setFiberStart: (id: string | null) => void;
  setSplitterRatio: (id: string, ratio: SplitterRatio) => void;
  // ─────────────────────────────────────────────────────────────────
  // Panel visibility
  // ─────────────────────────────────────────────────────────────────
  isLeftPanelOpen: boolean;
  isRightPanelOpen: boolean;
  toggleLeftPanel: () => void;
  toggleRightPanel: () => void;
  // ─────────────────────────────────────────────────────────────────
  // Modal state
  // ─────────────────────────────────────────────────────────────────
  activeModal: ActiveModal;
  setActiveModal: (m: ActiveModal) => void;
  editingPlacemark: EditingPlacemark | null;
  setEditingPlacemark: (p: EditingPlacemark | null) => void;
  // ─────────────────────────────────────────────────────────────────
  // Overture Maps streaming
  // ─────────────────────────────────────────────────────────────────
  overtureOn: OvertureToggles;
  toggleOverture: (cat: keyof OvertureToggles) => void;
  // ─────────────────────────────────────────────────────────────────
  // Ruler / measurement
  // ─────────────────────────────────────────────────────────────────
  measureMode: MeasureMode;
  setMeasureMode: (m: MeasureMode) => void;
  measureUnit: MeasureUnit;
  setMeasureUnit: (u: MeasureUnit) => void;
  measurement: MeasurementState | null;
  setMeasurement: (m: MeasurementState | null) => void;
  mouseNavEnabled: boolean;
  setMouseNavEnabled: (v: boolean) => void;
  // ─────────────────────────────────────────────────────────────────
  // 3D Globe projection & orbit
  // ─────────────────────────────────────────────────────────────────
  projection: ProjectionMode;
  setProjection: (p: ProjectionMode) => void;
  orbitMode: boolean;
  setOrbitMode: (v: boolean) => void;
  // ─────────────────────────────────────────────────────────────────
  // Mobile bottom tabs
  // ─────────────────────────────────────────────────────────────────
  mobileTab: MobileTab;
  setMobileTab: (t: MobileTab) => void;
}

const Ctx = createContext<PlannerContext | null>(null);

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [nodes, setNodes] = useState<FiberNode[]>([]);
  const [edges, setEdges] = useState<FiberEdge[]>([]);
  const [placemarks, setPlacemarks] = useState<Placemark[]>([]);
  const [tool, setTool] = useState<Tool>('select');
  const [osmOn, setOsmOn] = useState<OsmToggles>(DEFAULT_OSM_TOGGLES);
  const [heatOn, setHeatOn] = useState<boolean>(false);
  const [distFilter, setDistFilter] = useState<number>(0);
  const [cableTag, setCableTag] = useState<'all' | 'single' | 'multi' | 'micro'>('all');
  const [sessionId] = useState<string>(() => makeSessionId());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedPlacemarkId, setSelectedPlacemarkId] = useState<string | null>(null);
  const [fiberStartId, setFiberStartId] = useState<string | null>(null);
  const [heuristic, setHeuristic] = useState<number>(0);

  // ── Collapsible panels ──
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState<boolean>(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState<boolean>(true);

  // ── Modal state ──
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [editingPlacemark, setEditingPlacemark] = useState<EditingPlacemark | null>(null);

  // ── Overture Maps streaming ──
  const [overtureOn, setOvertureOn] = useState<OvertureToggles>({
    buildings: true,
    roads: true,
    places: false,
    base: true,
  });

  // ── 3D Globe projection & orbit ──
  const [projection, setProjection] = useState<ProjectionMode>('globe');
  const [orbitMode, setOrbitMode] = useState<boolean>(false);

  // ── Mobile bottom tabs ──
  const [mobileTab, setMobileTab] = useState<MobileTab>('map');

  // ── Ruler / measurement ──
  const [measureMode, setMeasureMode] = useState<MeasureMode>('line');
  const [measureUnit, setMeasureUnit] = useState<MeasureUnit>('meters');
  const [measurement, setMeasurement] = useState<MeasurementState | null>(null);
  const [mouseNavEnabled, setMouseNavEnabled] = useState<boolean>(true);

  const nodeSeq = useRef(0);
  const edgeSeq = useRef(0);
  const placemarkSeq = useRef(0);

  const summary = useMemo(() => summarize(nodes, edges), [nodes, edges]);
  const constraints = useMemo(
    () => constraintBars(nodes, edges, heuristic),
    [nodes, edges, heuristic],
  );

  const addNode = useCallback((lat: number, lng: number, type: NodeType) => {
    const seq = ++nodeSeq.current;
    const node: FiberNode = {
      id: `n${seq}`,
      label: makeLabel(type, seq),
      type,
      lat,
      lng,
      splitterRatio: '1:8',
    };
    setNodes((ns) => [...ns, node]);
    return node;
  }, []);

  const removeNode = useCallback((id: string) => {
    setNodes((ns) => ns.filter((n) => n.id !== id));
    setEdges((es) => es.filter((e) => e.a !== id && e.b !== id));
    setSelectedId((s) => (s === id ? null : s));
    setFiberStartId((f) => (f === id ? null : f));
  }, []);

  const updateNode = useCallback((id: string, patch: Partial<FiberNode>) => {
    setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  }, []);

  const addPlacemark = useCallback((lat: number, lng: number, type: PlacemarkType) => {
    const seq = ++placemarkSeq.current;
    const placemark: Placemark = {
      id: `pm${seq}`,
      label: makePlacemarkLabel(seq),
      type,
      lat,
      lng,
    };
    setPlacemarks((ps) => [...ps, placemark]);
    return placemark;
  }, []);

  const removePlacemark = useCallback((id: string) => {
    setPlacemarks((ps) => ps.filter((p) => p.id !== id));
    setSelectedPlacemarkId((s) => (s === id ? null : s));
  }, []);

  const updatePlacemark = useCallback((id: string, patch: Partial<Placemark>) => {
    setPlacemarks((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const addEdge = useCallback(
    (a: string, b: string, w: number, snapped: boolean, coords?: [number, number][]) => {
      setEdges((es) => {
        if (es.some((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))) return es;
        const id = `e${++edgeSeq.current}`;
        return [...es, { id, a, b, w, snapped, coords }];
      });
    },
    [],
  );

  const clearNetwork = useCallback(() => {
    nodeSeq.current = 0;
    edgeSeq.current = 0;
    placemarkSeq.current = 0;
    setNodes([]);
    setEdges([]);
    setPlacemarks([]);
    setSelectedId(null);
    setSelectedPlacemarkId(null);
    setFiberStartId(null);
    setHeuristic(0);
  }, []);

  // ── Import: replace all network data with parsed import result ──
  const importNetwork = useCallback(
    (data: ImportResult) => {
      // Sync sequence counters so future additions don't collide with imported IDs
      const maxNodeNum = Math.max(
        0,
        ...data.nodes.map((n) => parseInt(n.id.slice(1), 10) || 0),
      );
      const maxEdgeNum = Math.max(
        0,
        ...data.edges.map((e) => parseInt(e.id.slice(1), 10) || 0),
      );
      const maxPmNum = Math.max(
        0,
        ...data.placemarks.map((p) => parseInt(p.id.slice(2), 10) || 0),
      );
      nodeSeq.current = maxNodeNum;
      edgeSeq.current = maxEdgeNum;
      placemarkSeq.current = maxPmNum;

      setNodes(data.nodes);
      setEdges(data.edges);
      setPlacemarks(data.placemarks);
      setSelectedId(null);
      setSelectedPlacemarkId(null);
      setFiberStartId(null);
      setHeuristic(0);
      setTool('select');
    },
    [],
  );

  const toggleOsm = useCallback((cat: keyof OsmToggles) => {
    setOsmOn((o) => ({ ...o, [cat]: !o[cat] }));
  }, []);

  const toggleHeat = useCallback(() => setHeatOn((h) => !h), []);

  // ── Panel toggles ──
  const toggleLeftPanel = useCallback(() => setIsLeftPanelOpen((o) => !o), []);
  const toggleRightPanel = useCallback(() => setIsRightPanelOpen((o) => !o), []);

  // ── Overture toggles ──
  const toggleOverture = useCallback((cat: keyof OvertureToggles) => {
    setOvertureOn((o) => ({ ...o, [cat]: !o[cat] }));
  }, []);

  const setSplitterRatio = useCallback((id: string, ratio: SplitterRatio) => {
    updateNode(id, { splitterRatio: ratio });
  }, [updateNode]);

  const value: PlannerContext = {
    nodes,
    edges,
    placemarks,
    tool,
    osmOn,
    heatOn,
    distFilter,
    cableTag,
    sessionId,
    selectedId,
    selectedPlacemarkId,
    fiberStartId,
    summary,
    constraints,
    heuristic,
    setHeuristic,
    setTool,
    addNode,
    removeNode,
    updateNode,
    addPlacemark,
    removePlacemark,
    updatePlacemark,
    addEdge,
    importNetwork,
    clearNetwork,
    toggleOsm,
    toggleHeat,
    setDistFilter,
    setCableTag,
    select: setSelectedId,
    selectPlacemark: setSelectedPlacemarkId,
    setFiberStart: setFiberStartId,
    setSplitterRatio,
    // panel
    isLeftPanelOpen,
    isRightPanelOpen,
    toggleLeftPanel,
    toggleRightPanel,
    // modal
    activeModal,
    setActiveModal,
    editingPlacemark,
    setEditingPlacemark,
    // overture
    overtureOn,
    toggleOverture,
    // ruler
    measureMode,
    setMeasureMode,
    measureUnit,
    setMeasureUnit,
    measurement,
    setMeasurement,
    mouseNavEnabled,
    setMouseNavEnabled,
    // 3D Globe
    projection,
    setProjection,
    orbitMode,
    setOrbitMode,
    // mobile
    mobileTab,
    setMobileTab,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Access the planner store. */
export function usePlanner(): PlannerContext {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePlanner must be used within <PlannerProvider>');
  return v;
}
