// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — CesiumJS 3D Globe Viewport
//  Manages viewer lifecycle, Cesium layer creation, camera heading
//  tracking, and resize-on-panel-toggle. The parent App receives the
//  viewer + layer set via onViewerReady and drives all interaction
//  logic (click-to-place, temp line, edge drawing) using those refs.
// ════════════════════════════════════════════════════════════════════════════
import {
  useEffect,
  useRef,
} from 'react';
import * as Cesium from 'cesium';
import {
  createCesiumMap,
  NodesLayerCesium,
  EdgesLayerCesium,
  PlacemarkLayerCesium,
  HeatLayerCesium,
  TempLineCesium,
  OsmLayerCesium,
  getCameraHeading,
  type CesiumViewer,
} from '@geofiber/map';
import type {
  FiberNode,
  Placemark,
} from '@geofiber/core';

export interface LayerSet {
  nodes: NodesLayerCesium;
  edges: EdgesLayerCesium;
  osm: OsmLayerCesium;
  heat: HeatLayerCesium;
  temp: TempLineCesium;
  placemarks: PlacemarkLayerCesium;
}

export interface CesiumViewportProps {
  /** Whether left / right panels are open — triggers viewport resize. */
  isLeftPanelOpen: boolean;
  isRightPanelOpen: boolean;
  /** Called once with the viewer + layer set so the parent can drive camera. */
  onViewerReady: (viewer: CesiumViewer, layers: LayerSet) => void;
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
}

// Overture Maps 3D Tiles URLs (public Cesium ion-hosted assets)
export const OVERTURE_TILES: Record<string, string> = {
  buildings: 'https://overturemaps.io/3d-tiles/buildings/tileset.json',
  roads: 'https://overturemaps.io/3d-tiles/roads/tileset.json',
  places: 'https://overturemaps.io/3d-tiles/places/tileset.json',
};

/**
 * CesiumViewport — the central 3D globe canvas.
 * Creates the Cesium Viewer, all map layers, tracks camera heading,
 * and resizes when sidebars collapse/expand. Interaction logic lives
 * in the parent App, which receives the viewer + layers via callback.
 */
export function CesiumViewport({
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
}: CesiumViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<CesiumViewer | null>(null);

  // Keep latest props for use inside Cesium event handlers
  const stateRef = useRef({
    onPlaceNode,
    onNodeClick,
    onPlacemarkClick,
    onMouseMove,
    tool,
    fiberStartId,
  });
  stateRef.current = { onPlaceNode, onNodeClick, onPlacemarkClick, onMouseMove, tool, fiberStartId };

  // ── Viewer + layers lifecycle ────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return;

    let cancelled = false;
    let layers: LayerSet | null = null;
    let placeHandler: Cesium.ScreenSpaceEventHandler | null = null;
    let onMoveEnd: (() => void) | null = null;

    createCesiumMap(containerRef.current, import.meta.env.VITE_CESIUM_ION_TOKEN)
      .then((viewer) => {
        if (cancelled) return;
        viewerRef.current = viewer;

        // Initial fly-to over Lagos
        viewer.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(3.384, 6.455, 5000),
          duration: 0,
        });

        // Create all Cesium layers.
        // NodesLayerCesium and PlacemarkLayerCesium set up their own
        // ScreenSpaceEventHandlers for primitive picking; the parent App
        // drives tool-dependent behavior via the callbacks below (which
        // read the latest tool from stateRef).
        layers = {
          nodes: new NodesLayerCesium(viewer, {
            onNodeClick: (node) => {
              stateRef.current.onNodeClick(node);
            },
            onNodeContext: (node) => {
              stateRef.current.onNodeClick(node);
            },
          }),
          edges: new EdgesLayerCesium(viewer),
          osm: new OsmLayerCesium(viewer),
          heat: new HeatLayerCesium(viewer),
          temp: new TempLineCesium(viewer),
          placemarks: new PlacemarkLayerCesium(viewer, {
            onPlacemarkClick: (p) => stateRef.current.onPlacemarkClick(p),
            onPlacemarkContext: (p) => stateRef.current.onPlacemarkClick(p),
          }),
        };

        // Global map-click handler for node / placemark placement
        placeHandler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);

        placeHandler.setInputAction(
          (movement: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
            const t = stateRef.current.tool;
            const placementTools = ['olt', 'splitter', 'ont', 'jnc', 'site', 'landmark', 'reference', 'note'];
            if (!placementTools.includes(t)) return;

            // If we hit a primitive (node or placemark billboard), let the layer
            // handler deal with it — don't place a new node on top.
            const picked = viewer.scene.pick(movement.position);
            if (Cesium.defined(picked)) {
              if (picked.primitive instanceof Cesium.PointPrimitive || picked.primitive instanceof Cesium.Billboard) {
                return;
              }
            }

            // Raycast to globe surface for lat/lng
            const cartesian = viewer.camera.pickEllipsoid(
              movement.position,
              viewer.scene.globe.ellipsoid,
            );
            if (Cesium.defined(cartesian)) {
              const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
              const lng = Cesium.Math.toDegrees(cartographic.longitude);
              const lat = Cesium.Math.toDegrees(cartographic.latitude);
              stateRef.current.onPlaceNode(lat, lng, t);
            }
          },
          Cesium.ScreenSpaceEventType.LEFT_CLICK,
        );

        // Mouse-move handler — temp line preview during fiber drawing
        placeHandler.setInputAction(
          (movement: Cesium.ScreenSpaceEventHandler.MotionEvent) => {
            if (!stateRef.current.onMouseMove) return;
            // Raycast to get cursor lng/lat for temp line positioning
            const cartesian = viewer.camera.pickEllipsoid(
              movement.endPosition,
              viewer.scene.globe.ellipsoid,
            );
            if (Cesium.defined(cartesian)) {
              const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
              const lng = Cesium.Math.toDegrees(cartographic.longitude);
              const lat = Cesium.Math.toDegrees(cartographic.latitude);
              stateRef.current.onMouseMove({ lng, lat });
            }
          },
          Cesium.ScreenSpaceEventType.MOUSE_MOVE,
        );

        // Give the App access to the viewer + layers
        onViewerReady(viewer, layers);

        // Camera heading tracking for compass ring
        onMoveEnd = () => {
          onHeadingChange(Math.round(getCameraHeading(viewer)));
        };
        viewer.scene.camera.moveEnd.addEventListener(onMoveEnd);
      });

    // Cleanup
    return () => {
      cancelled = true;
      placeHandler?.destroy();
      if (layers) {
        layers.nodes.destroy();
        layers.edges.destroy();
        layers.osm.destroy();
        layers.heat.destroy();
        layers.temp.destroy();
        layers.placemarks.destroy();
      }
      const v = viewerRef.current;
      if (v) {
        onMoveEnd && v.scene.camera.moveEnd.removeEventListener(onMoveEnd);
        v.destroy();
        viewerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Resize viewport when panels collapse/expand ───────────────
  useEffect(() => {
    const v = viewerRef.current;
    if (!v) return;
    requestAnimationFrame(() => v.resize());
    const t = setTimeout(() => v.resize(), 220);
    return () => clearTimeout(t);
  }, [isLeftPanelOpen, isRightPanelOpen]);

  // ── Resize on window resize ───────────────────────────────────
  useEffect(() => {
    const v = viewerRef.current;
    if (!v) return;
    const onResize = () => v.resize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div
      ref={containerRef}
      id="cesiumContainer"
      className="viewport-canvas"
    />
  );
}
