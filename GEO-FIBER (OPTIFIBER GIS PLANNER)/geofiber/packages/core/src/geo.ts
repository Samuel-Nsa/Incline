// ═══════════════════════════════════════════════
//  GEO-FIBER core — geocoding, OSM (Overpass), road routing
//  Network calls live here (they return data); rendering is in @geofiber/map.
//  Ported from fibermap_v3.html geocode / fetchOSM / connectRoad.
// ═══════════════════════════════════════════════
import type { OsmToggles } from './types';

export interface BBox {
  s: number;
  w: number;
  n: number;
  e: number;
}

export interface GeocodeResult {
  lat: number;
  lng: number;
  displayName: string;
}

export interface OsmFeatures {
  roads: [number, number][][]; // each = polyline of [lng,lat]
  buildings: [number, number][][]; // each = polygon of [lng,lat]
  poles: { lng: number; lat: number }[];
  ducts: [number, number][][];
  count: number;
}

const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const OVERPASS = 'https://overpass-api.de/api/interpreter';
const OSRM = 'https://router.project-osrm.org/route/v1/driving';

/** Geocode a place name → first Nominatim hit. */
export async function geocode(
  query: string,
  signal?: AbortSignal,
): Promise<GeocodeResult | null> {
  const url = `${NOMINATIM}?format=json&q=${encodeURIComponent(query)}&limit=1`;
  const r = await fetch(url, { headers: { 'Accept-Language': 'en' }, signal });
  const d = (await r.json()) as { lat: string; lon: string; display_name: string }[];
  if (!d.length) return null;
  return {
    lat: +d[0].lat,
    lng: +d[0].lon,
    displayName: d[0].display_name,
  };
}

/** Build + run an Overpass query for the current viewport toggles. */
export async function fetchOSM(
  bbox: BBox,
  toggles: OsmToggles,
  signal?: AbortSignal,
): Promise<OsmFeatures> {
  const b = `${bbox.s},${bbox.w},${bbox.n},${bbox.e}`;
  let q = '';
  if (toggles.roads) q += `way["highway"](${b});`;
  if (toggles.buildings) q += `way["building"](${b});`;
  if (toggles.poles)
    q += `node["power"="pole"](${b});node["man_made"="pole"](${b});`;
  if (toggles.duct) q += `way["telecom"="duct"](${b});`;
  if (!q) return { roads: [], buildings: [], poles: [], ducts: [], count: 0 };

  const body = `[out:json][timeout:30];(${q});out body;>;out skel qt;`;
  const r = await fetch(OVERPASS, { method: 'POST', body, signal });
  const data = (await r.json()) as OverpassResponse;
  return parseOverpass(data);
}

interface OverpassResponse {
  elements: OverpassElement[];
}
type OverpassElement =
  | { type: 'node'; id: number; lat: number; lon: number; tags?: Record<string, string> }
  | { type: 'way'; id: number; nodes?: number[]; tags?: Record<string, string> };

/** Pure parse of an Overpass response into render-ready features. */
export function parseOverpass(data: OverpassResponse): OsmFeatures {
  const nm: Record<number, [number, number]> = {};
  data.elements
    .filter((e) => e.type === 'node')
    .forEach((n) => (nm[n.id] = [n.lon, n.lat]));

  const roads: [number, number][][] = [];
  const buildings: [number, number][][] = [];
  const ducts: [number, number][][] = [];
  const poles: { lng: number; lat: number }[] = [];

  for (const e of data.elements) {
    if (e.type !== 'way' || !e.nodes) continue;
    const c = (e.nodes || []).map((id) => nm[id]).filter(Boolean) as [number, number][];
    if (c.length < 2) continue;
    if (e.tags?.highway) roads.push(c);
    else if (e.tags?.building) buildings.push(c);
    else if (e.tags?.telecom === 'duct') ducts.push(c);
  }
  for (const e of data.elements) {
    if (e.type === 'node' && (e.tags?.power === 'pole' || e.tags?.man_made === 'pole'))
      poles.push({ lng: e.lon, lat: e.lat });
  }
  return {
    roads,
    buildings,
    poles,
    ducts,
    count: roads.length + buildings.length + poles.length + ducts.length,
  };
}

export interface RoadRoute {
  coords: [number, number][]; // [lng,lat]
  distance: number; // metres
}

/** Road-snap two points via OSRM; null on failure. */
export async function routeOSRM(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
  signal?: AbortSignal,
): Promise<RoadRoute | null> {
  const url = `${OSRM}/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
  const r = await fetch(url, { signal });
  const d = (await r.json()) as { code: string; routes?: { geometry: { coordinates: [number, number][] }; distance: number }[] };
  if (d.code !== 'Ok' || !d.routes?.length) return null;
  return { coords: d.routes[0].geometry.coordinates, distance: d.routes[0].distance };
}
