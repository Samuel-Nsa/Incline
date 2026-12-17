// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — MapLibre 2D/3D Globe Viewport
//  Manages viewer lifecycle, MapLibre layer creation, and resize-on-panel-toggle.
//  The parent App receives the map + layer set via onViewerReady and drives all
//  interaction logic (click-to-place, temp line, edge drawing) using those refs.
// ════════════════════════════════════════════════════════════════════════════
import {
  useEffect,
  useRef,
} from 'react';
import maplibre from 'maplibre-gl';
import {
  createFiberMap,
  NodesLayer,
  EdgesLayer,
  PlacemarkLayer,
  HeatLayer,
  TempLine,
  OsmLayer,
  DEFAULT_PITCH,
  DEFAULT_BEARING,
} from '@geofiber/map';
import type { ProjectionMode } from '@geofiber/map';
import type { FiberNode, Placemark } from '@geofiber/core';
import { usePlanner } from '../store';

export interface LayerSet {
  nodes: NodesLayer;
  edges: EdgesLayer;
  osm: OsmLayer;
  heat: HeatLayer;
  temp: TempLine;
  placemarks: PlacemarkLayer;
}

export interface MapLibreViewportProps {
  /** Whether left / right panels are open — triggers viewport resize. */
  isLeftPanelOpen: boolean;
  isRightPanelOpen: boolean;
  /** Called once with the map + layer set so the parent can drive camera. */
  onViewerReady: (map: maplibre.Map, layers: LayerSet) => void;
  /** Live camera heading for the compass ring. */
  onHeadingChange: (heading: number) => void;
  /** Click-to-place a node (lat, lng, tool). */
  onPlaceNode: (lat: number, lng: number, tool: string) => void;
  /** Node clicked for selection / connect / delete. */
  onNodeClick: (node: FiberNode) => void;
  /** Placemark clicked for selection. */
  onPlacemarkClick: (placemark: Placemark) => void;
  /** Called on mouse move — used for temp-line preview during fiber drawing. */
  onMouseMove?: (lngLat: { lng: number; lat: number }) => void;
  /** Currently active tool. */
  tool: string;
  /** Node currently being connected (for temp line). */
  fiberStartId: string | null;
  /** Projection mode: 'mercator' (flat) or 'globe' (true 3D globe like Cesium) */
  projection?: ProjectionMode;
  /** Enable 3D terrain and sky (auto-enabled for globe mode) */
  enable3D?: boolean;
  /** Initial pitch (tilt) in degrees, 0-85 */
  pitch?: number;
  /** Initial bearing (rotation) in degrees */
  bearing?: number;
}

// Default center (Lagos)
const DEFAULT_CENTER: [number, number] = [3.384, 6.455];
const DEFAULT_ZOOM = 15;

/**
 * MapLibreViewport — the central 2D map canvas.
 * Creates the MapLibre Map, all map layers, tracks camera heading,
 * and resizes when sidebars collapse/expand. Interaction logic lives
 * in the parent App, which receives the map + layers via callback.
 */
export function MapLibreViewport({
  isLeftPanelOpen,
  isRightPanelOpen,
  onViewerReady,
  onHeadingChange,
  onPlaceNode,
  onNodeClick,
  onPlacemarkClick,
  onMouseMove,
  tool,
  fiberStartId,
  projection,
  enable3D = false,
  pitch = DEFAULT_PITCH,
  bearing = DEFAULT_BEARING,
}: MapLibreViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibre.Map | null>(null);
  const orbitAnimationFrameRef = useRef<number | null>(null);

  // Get orbit mode from store; projection/enable3D/pitch/bearing come from props (with store as fallback)
  const { orbitMode, projection: storeProjection } = usePlanner();
  const effectiveProjection = projection ?? storeProjection;
  const effectiveEnable3D = enable3D ?? false;

  // Keep latest props for use inside MapLibre event handlers
  const stateRef = useRef({
    onPlaceNode,
    onNodeClick,
    onPlacemarkClick,
    onMouseMove,
    tool,
    fiberStartId,
  });
  stateRef.current = { onPlaceNode, onNodeClick, onPlacemarkClick, onMouseMove, tool, fiberStartId };

  // ── Map + layers lifecycle ──────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return;

    let cancelled = false;
    let layers: LayerSet | null = null;
    let map: maplibre.Map | null = null;

    // Wait for container to have dimensions (flex layout needs to settle)
    const initializeMap = () => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        // Container not ready yet, try again next frame
        requestAnimationFrame(initializeMap);
        return;
      }

      map = createFiberMap(container, { projection: effectiveProjection, enable3D: effectiveEnable3D, pitch, bearing });

      // Initial view - use appropriate zoom for projection
      const initialZoom = effectiveProjection === 'globe' ? 3.5 : DEFAULT_ZOOM;
      map.jumpTo({
        center: DEFAULT_CENTER,
        zoom: initialZoom,
      });

      if (cancelled) {
        map.remove();
        return;
      }
      mapRef.current = map;

      // Create all MapLibre layers
      layers = {
        nodes: new NodesLayer(map, {
          onNodeClick: (node) => stateRef.current.onNodeClick(node),
          onNodeContext: (node) => stateRef.current.onNodeClick(node),
        }),
        edges: new EdgesLayer(map),
        osm: new OsmLayer(map),
        heat: new HeatLayer(map),
        temp: new TempLine(map),
        placemarks: new PlacemarkLayer(map, {
          onPlacemarkClick: (p) => stateRef.current.onPlacemarkClick(p),
          onPlacemarkContext: (p) => stateRef.current.onPlacemarkClick(p),
        }),
      };

      // Global map-click handler for node / placemark placement
      map.on('click', (e) => {
        const t = stateRef.current.tool;
        const placementTools = ['olt', 'splitter', 'ont', 'jnc', 'site', 'landmark', 'reference', 'note'];
        if (!placementTools.includes(t)) return;

        // Get lat/lng from click (markers are HTML, not MapLibre layers)
        const lngLat = e.lngLat;
        stateRef.current.onPlaceNode(lngLat.lat, lngLat.lng, t);
      });

      // Mouse-move handler — temp line preview during fiber drawing
      map.on('mousemove', (e) => {
        if (!stateRef.current.onMouseMove) return;
        const lngLat = e.lngLat;
        stateRef.current.onMouseMove({ lng: lngLat.lng, lat: lngLat.lat });
      });

      // Give the App access to the map + layers
      onViewerReady(map, layers);

      // Camera heading tracking for compass ring
      const handleRotate = () => {
        onHeadingChange(Math.round(map!.getBearing()));
      };
      map!.on('rotate', handleRotate);
    };

    // Start initialization
    requestAnimationFrame(initializeMap);
    // Also try with a timeout as fallback
    const timeoutId = setTimeout(initializeMap, 220);

    // Cleanup
    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      if (orbitAnimationFrameRef.current) cancelAnimationFrame(orbitAnimationFrameRef.current);
      const m = map;
      if (m) {
        if (layers) {
          layers.nodes.clear();
          layers.edges.clear();
          layers.osm.clear();
          layers.heat.clear();
          layers.temp.hide();
          layers.placemarks.clear();
        }
        m.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // ── Handle projection changes (recreate map) ────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    // MapLibre doesn't support changing projection dynamically
    // Need to recreate the map - this is handled by the key prop on parent
  }, [effectiveProjection]);

  // ── Globe Orbit Mode (auto-rotate camera) ───────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || effectiveProjection !== 'globe') return;

    let cancelled = false;
    const orbitSpeed = 0.08; // degrees per frame

    const animateOrbit = () => {
      if (cancelled || !mapRef.current) return;
      const m = mapRef.current;
      if (!orbitMode) {
        orbitAnimationFrameRef.current = requestAnimationFrame(animateOrbit);
        return;
      }
      m.rotateTo((m.getBearing() + orbitSpeed) % 360, { duration: 0, animate: false });
      onHeadingChange(Math.round(m.getBearing()));
      orbitAnimationFrameRef.current = requestAnimationFrame(animateOrbit);
    };

    if (orbitMode) {
      orbitAnimationFrameRef.current = requestAnimationFrame(animateOrbit);
    }

    return () => {
      cancelled = true;
      if (orbitAnimationFrameRef.current) cancelAnimationFrame(orbitAnimationFrameRef.current);
    };
  }, [orbitMode, effectiveProjection, onHeadingChange]);

  // ── Resize viewport when panels collapse/expand ───────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.resize();
  }, [isLeftPanelOpen, isRightPanelOpen]);

  // ── Resize on window resize ───────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const onResize = () => map.resize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div
      ref={containerRef}
      id="mapContainer"
      className="viewport-canvas"
    />
  );
}
