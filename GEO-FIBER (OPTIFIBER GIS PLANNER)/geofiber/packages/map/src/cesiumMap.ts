// ═══════════════════════════════════════════════
//  GEO-FIBER map — CesiumJS viewer initialization
//  Creates a 3D globe Viewer with Overture Maps support,
//  3D Tiles, and a dark theme matching the SaaS aesthetic.
// ═══════════════════════════════════════════════
import * as Cesium from 'cesium';

export const DEFAULT_CENTER: [number, number] = [3.384, 6.455]; // [lng, lat] Lagos
export const DEFAULT_HEIGHT = 5000; // metres above ground

export type CesiumViewer = Cesium.Viewer;

/**
 * Create a CesiumJS 3D globe viewer.
 * Mirrors createFiberMap() but produces a full 3D globe with terrain.
 * Cesium's default widgets are disabled — custom UI (CompassRing, etc.)
 * lives in the React layer.
 *
 * @param ionToken Optional Cesium ion access token for world terrain
 *   and 3D Tiles. When omitted, the globe renders with flat ellipsoid
 *   terrain (no elevation data).
 */
export async function createCesiumMap(container: HTMLElement, ionToken?: string): Promise<CesiumViewer> {
  // Ensure Cesium has the right base URL for workers/assets.
  // In dev, Vite's configureServer middleware serves the raw Cesium
  // files from node_modules at this path; in build, the same files
  // are copied to dist/cesium/ so the URLs resolve identically.
  if (!(window as unknown as { CESIUM_BASE_URL?: string }).CESIUM_BASE_URL) {
    (window as unknown as { CESIUM_BASE_URL: string }).CESIUM_BASE_URL =
      '/cesium/';
  }

  // Dark slate imagery — CARTO Dark Matter (no token needed).
  const darkBaseLayer = new Cesium.ImageryLayer(
    new Cesium.UrlTemplateImageryProvider({
      url: 'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      credit: '© CARTO · © OpenStreetMap contributors',
    }),
  );

  // 3D globe with terrain (async in Cesium 1.140+)
  // Cesium World Terrain requires a Cesium ion access token. When one is
  // provided we load real terrain; otherwise we fall back to a flat
  // ellipsoid so the globe still renders without elevation data.
  let terrainProvider: Cesium.TerrainProvider;
  if (ionToken) {
    Cesium.Ion.defaultAccessToken = ionToken;
    terrainProvider = await Cesium.createWorldTerrainAsync();
  } else {
    terrainProvider = new Cesium.EllipsoidTerrainProvider({
      ellipsoid: Cesium.Ellipsoid.WGS84,
    });
  }

  const viewer = new Cesium.Viewer(container, {
    // 3D globe with terrain
    terrainProvider,
    // Dark base layer for the slate SaaS aesthetic
    baseLayer: darkBaseLayer,

    // Hide default Cesium UI widgets — we provide custom React controls
    baseLayerPicker: false,
    fullscreenButton: false,
    vrButton: false,
    sceneModePicker: false,
    timeline: false,
    animation: false,
    homeButton: false,
    infoBox: false,
    selectionIndicator: false,
    navigationHelpButton: false,
    navigationInstructionsInitiallyVisible: false,
    contextOptions: {
      requestWebgl1: false,
    },
    // Atmosphere gives that Earth-from-space feel
    skyAtmosphere: new Cesium.SkyAtmosphere(Cesium.Ellipsoid.WGS84),
    skyBox: new Cesium.SkyBox({}),
    // Scene mode 3D (globe)
    sceneMode: Cesium.SceneMode.SCENE3D,
  });

  // Initial camera position over Lagos
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(
      DEFAULT_CENTER[0],
      DEFAULT_CENTER[1],
      DEFAULT_HEIGHT,
    ),
    duration: 0, // snap instantly
  });

  // Enable all orbit/zoom/pan controls for the 3D globe
  viewer.scene.screenSpaceCameraController.enableTranslate = true;
  viewer.scene.screenSpaceCameraController.enableRotate = true;
  viewer.scene.screenSpaceCameraController.enableZoom = true;
  viewer.scene.screenSpaceCameraController.enableTilt = true;
  viewer.scene.screenSpaceCameraController.enableLook = true;

  return viewer;
}

/** Current camera heading in degrees (0 = north). */
export function getCameraHeading(viewer: CesiumViewer): number {
  return Cesium.Math.toDegrees(viewer.camera.heading);
}

/** Current camera pitch in degrees (-90 = nadir, 0 = horizon). */
export function getCameraPitch(viewer: CesiumViewer): number {
  return Cesium.Math.toDegrees(viewer.camera.pitch);
}

/** Current camera roll in degrees. */
export function getCameraRoll(viewer: CesiumViewer): number {
  return Cesium.Math.toDegrees(viewer.camera.roll);
}

/** Degrees → Cesium Cartographic. */
export function lngLatToCartographic(lng: number, lat: number, height = 0): Cesium.Cartographic {
  return Cesium.Cartographic.fromDegrees(lng, lat, height);
}

/** Degrees → Cesium Cartesian3. */
export function lngLatToCartesian(lng: number, lat: number, height = 0): Cesium.Cartesian3 {
  return Cesium.Cartesian3.fromDegrees(lng, lat, height);
}

/** Degrees array → Cesium Cartesian3 array (for polylines). */
export function coordsToCartesian(coords: [number, number][]): Float64Array {
  return new Float64Array(coords.flatMap(([lng, lat]) => [lng, lat, 0]));
}

/** Degrees array with heights → Cesium Cartesian3 array. */
export function coordsToCartesian3D(coords: [number, number, number][]): Float64Array {
  return new Float64Array(coords.flatMap(([lng, lat, h]) => [lng, lat, h ?? 0]));
}
