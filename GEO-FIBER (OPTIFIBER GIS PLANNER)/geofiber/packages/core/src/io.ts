// ═══════════════════════════════════════════════
//  GEO-FIBER core — GeoJSON / KML / KMZ / CSV import & export
//  Parses external geospatial formats into the internal
//  FiberNode / FiberEdge / Placemark model, and exports
//  the model back to those formats.
// ═══════════════════════════════════════════════
import type { FiberNode, FiberEdge, Placemark, NodeType, PlacemarkType } from './types';
import { haversine } from './graph';

/** Result of parsing an imported file. */
export interface ImportResult {
  nodes: FiberNode[];
  edges: FiberEdge[];
  placemarks: Placemark[];
  warnings: string[];
}

// ═══ Internal helpers ═══

const NODE_TYPE_MAP: Record<string, NodeType> = {
  olt: 'olt',
  splitter: 'splitter',
  ont: 'ont',
  jnc: 'jnc',
  junction: 'jnc',
};

const PLACEMARK_TYPE_MAP: Record<string, PlacemarkType> = {
  site: 'site',
  landmark: 'landmark',
  reference: 'reference',
  note: 'note',
};

function normalizeType(raw: string): { kind: 'node' | 'placemark' | 'unknown'; type: NodeType | PlacemarkType } {
  const t = raw.toLowerCase().trim();
  if (t in NODE_TYPE_MAP) return { kind: 'node', type: NODE_TYPE_MAP[t] };
  if (t in PLACEMARK_TYPE_MAP) return { kind: 'placemark', type: PLACEMARK_TYPE_MAP[t] };
  // Heuristics: if the label suggests a node type
  if (t.includes('olt') || t.includes('terminal')) return { kind: 'node', type: 'olt' };
  if (t.includes('split')) return { kind: 'node', type: 'splitter' };
  if (t.includes('ont') || t.includes('ont') || t.includes('customer') || t.includes('premise'))
    return { kind: 'node', type: 'ont' };
  if (t.includes('jnc') || t.includes('junction') || t.includes('splice'))
    return { kind: 'node', type: 'jnc' };
  return { kind: 'unknown', type: t as NodeType | PlacemarkType };
}

let importNodeSeq = 0;
let importEdgeSeq = 0;
let importPlacemarkSeq = 0;

function resetImportSeq() {
  importNodeSeq = 0;
  importEdgeSeq = 0;
  importPlacemarkSeq = 0;
}

function nextNodeId(): string {
  return `n${++importNodeSeq}`;
}

function nextEdgeId(): string {
  return `e${++importEdgeSeq}`;
}

function nextPlacemarkId(): string {
  return `pm${++importPlacemarkSeq}`;
}

function makeNodeLabel(type: NodeType, seq: number): string {
  const prefix =
    type === 'jnc' ? 'JNC' : type === 'ont' ? 'ONT' : type === 'splitter' ? 'SPL' : 'OLT';
  return `${prefix}-${seq}`;
}

function makePlacemarkLabel(seq: number): string {
  return `PM-${seq}`;
}

// ═══ GeoJSON Import ═══

interface GeoJSONFeature {
  type: string;
  geometry?: {
    type: string;
    coordinates: unknown;
  };
  properties?: Record<string, unknown>;
}

interface GeoJSONCollection {
  type: string;
  features?: GeoJSONFeature[];
}

/**
 * Parse a GeoJSON string and convert to internal model.
 * Supports Point, MultiPoint, LineString, MultiLineString geometries.
 */
export function importGeoJSON(text: string): ImportResult {
  resetImportSeq();
  const result: ImportResult = { nodes: [], edges: [], placemarks: [], warnings: [] };
  let data: GeoJSONCollection;
  try {
    data = JSON.parse(text) as GeoJSONCollection;
  } catch (e) {
    result.warnings.push('Invalid GeoJSON — file could not be parsed.');
    return result;
  }

  if (data.type !== 'FeatureCollection' && data.type !== 'Feature') {
    result.warnings.push('GeoJSON must be a Feature or FeatureCollection.');
    return result;
  }

  const features: GeoJSONFeature[] =
    data.type === 'Feature' ? [data as unknown as GeoJSONFeature] : (data.features ?? []);

  // Collect points first so we can match LineString endpoints to nodes.
  const pointNodes: { lat: number; lng: number; node: FiberNode }[] = [];
  const pointPlacemarks: { lat: number; lng: number; pm: Placemark }[] = [];

  for (const f of features) {
    if (!f.geometry) continue;
    const props = f.properties ?? {};

    if (f.geometry.type === 'Point') {
      const [lng, lat] = f.geometry.coordinates as [number, number];
      if (typeof lat !== 'number' || typeof lng !== 'number') continue;
      const rawType = String(props.type ?? props.class ?? props.nodeType ?? props.feature ?? '');
      const { kind, type } = normalizeType(rawType);
      if (kind === 'node') {
        const node: FiberNode = {
          id: nextNodeId(),
          label: String(props.label ?? props.name ?? makeNodeLabel(type as NodeType, importNodeSeq)),
          type: type as NodeType,
          lat,
          lng,
          splitterRatio: '1:8',
        };
        result.nodes.push(node);
        pointNodes.push({ lat, lng, node });
      } else if (kind === 'placemark') {
        const pm: Placemark = {
          id: nextPlacemarkId(),
          label: String(props.label ?? props.name ?? makePlacemarkLabel(importPlacemarkSeq)),
          type: type as PlacemarkType,
          lat,
          lng,
        };
        result.placemarks.push(pm);
        pointPlacemarks.push({ lat, lng, pm });
      } else {
        // Unknown type — default to onT
        const node: FiberNode = {
          id: nextNodeId(),
          label: String(props.label ?? props.name ?? makeNodeLabel('ont', importNodeSeq)),
          type: 'ont',
          lat,
          lng,
          splitterRatio: '1:8',
        };
        result.nodes.push(node);
        pointNodes.push({ lat, lng, node });
        result.warnings.push(`Unknown feature type "${rawType}" — placed as ONT.`);
      }
    } else if (f.geometry.type === 'MultiPoint') {
      const coords = f.geometry.coordinates as [number, number][];
      for (const [lng, lat] of coords) {
        if (typeof lat !== 'number' || typeof lng !== 'number') continue;
        const node: FiberNode = {
          id: nextNodeId(),
          label: makeNodeLabel('ont', importNodeSeq),
          type: 'ont',
          lat,
          lng,
          splitterRatio: '1:8',
        };
        result.nodes.push(node);
        pointNodes.push({ lat, lng, node });
      }
    } else if (
      f.geometry.type === 'LineString' ||
      f.geometry.type === 'MultiLineString'
    ) {
      const coordSets: [number, number][][] =
        f.geometry.type === 'LineString'
          ? [f.geometry.coordinates as [number, number][]]
          : (f.geometry.coordinates as [number, number][][]);

      for (const coords of coordSets) {
        if (!coords || coords.length < 2) continue;
        const pathCoords = coords.filter(
          (c): c is [number, number] => Array.isArray(c) && c.length >= 2,
        );
        if (pathCoords.length < 2) continue;

        const [startLng, startLat] = pathCoords[0];
        const [endLng, endLat] = pathCoords[pathCoords.length - 1];

        // Try to match endpoints to existing nodes.
        const a = findNearestNode(pointNodes, startLat, startLng);
        const b = findNearestNode(pointNodes, endLat, endLng);

        if (a && b && a.node !== b.node) {
          const w = haversine(a.lat, a.lng, b.lat, b.lng);
          result.edges.push({
            id: nextEdgeId(),
            a: a.node.id,
            b: b.node.id,
            w,
            snapped: pathCoords.length > 2,
            coords: pathCoords.map(([lng, lat]) => [lng, lat] as [number, number]),
          });
        } else {
          // Create nodes at the endpoints if they don't exist.
          const nA: FiberNode = {
            id: nextNodeId(),
            label: makeNodeLabel('jnc', importNodeSeq),
            type: 'jnc',
            lat: startLat,
            lng: startLng,
            splitterRatio: '1:8',
          };
          const nB: FiberNode = {
            id: nextNodeId(),
            label: makeNodeLabel('jnc', importNodeSeq),
            type: 'jnc',
            lat: endLat,
            lng: endLng,
            splitterRatio: '1:8',
          };
          result.nodes.push(nA, nB);
          pointNodes.push({ lat: startLat, lng: startLng, node: nA }, { lat: endLat, lng: endLng, node: nB });
          const w = haversine(startLat, startLng, endLat, endLng);
          result.edges.push({
            id: nextEdgeId(),
            a: nA.id,
            b: nB.id,
            w,
            snapped: pathCoords.length > 2,
            coords: pathCoords.map(([lng, lat]) => [lng, lat] as [number, number]),
          });
        }
      }
    }
  }

  return result;
}

function findNearestNode(
  nodes: { lat: number; lng: number; node: FiberNode }[],
  lat: number,
  lng: number,
  threshold = 5, // metres
): { lat: number; lng: number; node: FiberNode } | null {
  let best: { lat: number; lng: number; node: FiberNode } | null = null;
  let bestDist = Infinity;
  for (const n of nodes) {
    const d = haversine(n.lat, n.lng, lat, lng);
    if (d < bestDist) {
      bestDist = d;
      best = n;
    }
  }
  if (bestDist <= threshold) return best;
  return null;
}

// ═══ CSV Import ═══

/**
 * Parse a CSV string (id,label,type,lat,lng[,connections]) into nodes + placemarks.
 * Supports both the app's own CSV format and simple lat/lng CSV with a header row.
 */
export function importCSV(text: string): ImportResult {
  resetImportSeq();
  const result: ImportResult = { nodes: [], edges: [], placemarks: [], warnings: [] };

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return result;

  // Detect header row
  const header = lines[0].toLowerCase();
  const hasHeader =
    header.includes('lat') && header.includes('lng') && header.includes('type');

  const dataLines = hasHeader ? lines.slice(1) : lines;

  let idCol = -1,
    labelCol = -1,
    typeCol = -1,
    latCol = -1,
    lngCol = -1,
    connCol = -1;

  if (hasHeader) {
    const cols = lines[0].split(',').map((c) => c.trim().toLowerCase());
    cols.forEach((c, i) => {
      if (c === 'id') idCol = i;
      else if (c === 'label' || c === 'name') labelCol = i;
      else if (c === 'type' || c === 'nodetype' || c === 'feature') typeCol = i;
      else if (c === 'lat' || c === 'latitude') latCol = i;
      else if (c === 'lng' || c === 'lon' || c === 'longitude') lngCol = i;
      else if (c === 'connections' || c === 'conn') connCol = i;
    });
  } else {
    // Assume standard format: id,label,type,lat,lng,connections
    const cols = lines[0].split(',').length;
    idCol = 0;
    labelCol = 1;
    typeCol = 2;
    latCol = 3;
    lngCol = 4;
    if (cols >= 6) connCol = 5;
  }

  if (latCol < 0 || lngCol < 0) {
    result.warnings.push('CSV must have lat and lng columns.');
    return result;
  }

  for (const line of dataLines) {
    const fields = parseCSVLine(line);
    if (fields.length < Math.max(latCol, lngCol) + 1) continue;

    const lat = parseFloat(fields[latCol]);
    const lng = parseFloat(fields[lngCol]);
    if (isNaN(lat) || isNaN(lng)) continue;

    const rawType = typeCol >= 0 ? fields[typeCol] : 'ont';
    const { kind, type } = normalizeType(rawType);

    if (kind === 'node') {
      const t = type as NodeType;
      const label =
        labelCol >= 0 && fields[labelCol]
          ? fields[labelCol]
          : makeNodeLabel(t, importNodeSeq);
      const ratioField = fields.find((f) => ['1:4','1:8','1:16','1:32'].includes(f.trim()));
      result.nodes.push({
        id: idCol >= 0 && fields[idCol] ? fields[idCol] : nextNodeId(),
        label,
        type: t,
        lat,
        lng,
        splitterRatio: (ratioField && t === 'splitter' ? ratioField.trim() : '1:8') as FiberNode['splitterRatio'],
      });
    } else if (kind === 'placemark') {
      const t = type as PlacemarkType;
      const label =
        labelCol >= 0 && fields[labelCol]
          ? fields[labelCol]
          : makePlacemarkLabel(importPlacemarkSeq);
      result.placemarks.push({
        id: idCol >= 0 && fields[idCol] ? fields[idCol] : nextPlacemarkId(),
        label,
        type: t,
        lat,
        lng,
      });
    } else {
      result.nodes.push({
        id: idCol >= 0 && fields[idCol] ? fields[idCol] : nextNodeId(),
        label: labelCol >= 0 && fields[labelCol] ? fields[labelCol] : makeNodeLabel('ont', importNodeSeq),
        type: 'ont',
        lat,
        lng,
        splitterRatio: '1:8',
      });
    }
  }

  // Build edges from connections column if present
  if (connCol >= 0) {
    for (let i = 0; i < dataLines.length; i++) {
      const fields = parseCSVLine(dataLines[i]);
      if (fields.length < connCol + 1) continue;
      const connections = fields[connCol];
      if (!connections || connections === '0') continue;
    }
    result.warnings.push(
      'CSV connections column detected — edges must be drawn manually.',
    );
  }

  return result;
}

function parseCSVLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

// ═══ KML Import ═══

/**
 * Parse a KML string and convert to internal model.
 */
export function importKML(text: string): ImportResult {
  resetImportSeq();
  const result: ImportResult = { nodes: [], edges: [], placemarks: [], warnings: [] };

  // Extract all Placemarks using regex (lightweight, avoids full DOM parser issues)
  const pmRe = /<Placemark[\s\S]*?<\/Placemark>/gi;
  const pms = text.match(pmRe) ?? [];

  const pointNodes: { lat: number; lng: number; node: FiberNode }[] = [];

  for (const pm of pms) {
    // Get name
    const nameMatch = pm.match(/<name[^>]*>([^<]+)<\/name>/i);
    const name = nameMatch ? nameMatch[1].trim() : '';

    // Get description (parsed for potential type extraction but not currently used)
    void pm.match(/<description[^>]*>([\s\S]*?)<\/description>/i);

    // Extract type from description or extended data
    let rawType = '';
    const typeMatch = pm.match(/<Data name=["'](?:type|nodetype|feature|class)["'][^>]*>\s*<value>([^<]+)<\/value>/i);
    if (typeMatch) rawType = typeMatch[1].trim();
    else if (name) rawType = name.split(/[\s-_]/i)[0];

    // Parse Point
    const pointMatch = pm.match(/<Point[^>]*>[\s\S]*?<coordinates[^>]*>([^<]+)<\/coordinates>/i);
    if (pointMatch) {
      const coords = parseKmlCoords(pointMatch[1]);
      if (coords) {
        const { kind, type } = normalizeType(rawType || (name ? name : 'ont'));
        if (kind === 'node') {
          const t = type as NodeType;
          const node: FiberNode = {
            id: nextNodeId(),
            label: name || makeNodeLabel(t, importNodeSeq),
            type: t,
            lat: coords.lat,
            lng: coords.lng,
            splitterRatio: '1:8',
          };
          result.nodes.push(node);
          pointNodes.push({ lat: coords.lat, lng: coords.lng, node });
        } else if (kind === 'placemark') {
          const t = type as PlacemarkType;
          const pm_node: Placemark = {
            id: nextPlacemarkId(),
            label: name || makePlacemarkLabel(importPlacemarkSeq),
            type: t,
            lat: coords.lat,
            lng: coords.lng,
          };
          result.placemarks.push(pm_node);
        } else {
          const node: FiberNode = {
            id: nextNodeId(),
            label: name || makeNodeLabel('ont', importNodeSeq),
            type: 'ont',
            lat: coords.lat,
            lng: coords.lng,
            splitterRatio: '1:8',
          };
          result.nodes.push(node);
          pointNodes.push({ lat: coords.lat, lng: coords.lng, node });
        }
      }
    }

    // Parse LineString
    const lineMatch = pm.match(/<LineString[^>]*>[\s\S]*?<coordinates[^>]*>([\s\S]+?)<\/coordinates>/i);
    if (lineMatch) {
      const coords = parseKmlLineCoords(lineMatch[1]);
      if (coords.length >= 2) {
        const start = coords[0];
        const end = coords[coords.length - 1];
        const a = findNearestNode(pointNodes, start.lat, start.lng);
        const b = findNearestNode(pointNodes, end.lat, end.lng);

        if (a && b && a.node !== b.node) {
          const w = haversine(a.lat, a.lng, b.lat, b.lng);
          result.edges.push({
            id: nextEdgeId(),
            a: a.node.id,
            b: b.node.id,
            w,
            snapped: coords.length > 2,
            coords: coords.map((c) => [c.lng, c.lat] as [number, number]),
          });
        } else if (a || b) {
          // One endpoint matches — create the other
          const existing = a || b;
          const otherEnd = a ? { lat: end.lat, lng: end.lng } : { lat: start.lat, lng: start.lng };
          const newNode: FiberNode = {
            id: nextNodeId(),
            label: makeNodeLabel('jnc', importNodeSeq),
            type: 'jnc',
            lat: otherEnd.lat,
            lng: otherEnd.lng,
            splitterRatio: '1:8',
          };
          result.nodes.push(newNode);
          pointNodes.push({ lat: otherEnd.lat, lng: otherEnd.lng, node: newNode });
          const w = haversine(existing!.lat, existing!.lng, otherEnd.lat, otherEnd.lng);
          result.edges.push({
            id: nextEdgeId(),
            a: existing!.node.id,
            b: newNode.id,
            w,
            snapped: coords.length > 2,
            coords: coords.map((c) => [c.lng, c.lat] as [number, number]),
          });
        } else {
          // No endpoints match — create both
          const nA: FiberNode = {
            id: nextNodeId(),
            label: name || makeNodeLabel('jnc', importNodeSeq),
            type: 'jnc',
            lat: start.lat,
            lng: start.lng,
            splitterRatio: '1:8',
          };
          const nB: FiberNode = {
            id: nextNodeId(),
            label: makeNodeLabel('jnc', importNodeSeq),
            type: 'jnc',
            lat: end.lat,
            lng: end.lng,
            splitterRatio: '1:8',
          };
          result.nodes.push(nA, nB);
          pointNodes.push({ lat: start.lat, lng: start.lng, node: nA }, { lat: end.lat, lng: end.lng, node: nB });
          const w = haversine(start.lat, start.lng, end.lat, end.lng);
          result.edges.push({
            id: nextEdgeId(),
            a: nA.id,
            b: nB.id,
            w,
            snapped: coords.length > 2,
            coords: coords.map((c) => [c.lng, c.lat] as [number, number]),
          });
        }
      }
    }
  }

  return result;
}

interface KmlCoord {
  lng: number;
  lat: number;
  alt: number;
}

function parseKmlCoords(str: string): KmlCoord | null {
  // Format: "lng,lat,alt" or "lng,lat"
  const parts = str.trim().split(',');
  const lng = parseFloat(parts[0]);
  const lat = parseFloat(parts[1]);
  const alt = parts[2] ? parseFloat(parts[2]) : 0;
  if (isNaN(lng) || isNaN(lat)) return null;
  return { lng, lat, alt };
}

function parseKmlLineCoords(str: string): KmlCoord[] {
  // KML LineString coords are space or newline-separated "lng,lat,alt" tuples
  const tuples = str
    .trim()
    .split(/\s+/)
    .filter((s) => s.length > 0);
  const result: KmlCoord[] = [];
  for (const t of tuples) {
    const c = parseKmlCoords(t);
    if (c) result.push(c);
  }
  return result;
}

// ═══ KMZ Import ═══

/**
 * Parse a KMZ file (ZIP containing KML) via JSZip.
 */
export async function importKMZ(buffer: ArrayBuffer): Promise<ImportResult> {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const zipObj = await zip.loadAsync(buffer);
  const kmlFile = Object.keys(zipObj.files).find(
    (f) => f.toLowerCase().endsWith('.kml'),
  );
  if (!kmlFile) {
    return { nodes: [], edges: [], placemarks: [], warnings: ['KMZ did not contain a .kml file.'] };
  }
  const kmlText = await zipObj.file(kmlFile)!.async('string');
  return importKML(kmlText);
}

// ═══ KML Export ═══

const KML_HEADER = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/gx/2.2">
<Document>
  <name>GEO-FIBER Export</name>
  <description>Exported from OPTIFIBER GIS Planner</description>`;

const KML_FOOTER = `
</Document>
</kml>`;

function nodeTypeToKmlName(type: NodeType): string {
  return {
    olt: 'OLT',
    splitter: 'Splitter',
    ont: 'ONT',
    jnc: 'Junction',
  }[type];
}

function placemarkTypeToKmlName(type: PlacemarkType): string {
  return {
    site: 'Site',
    landmark: 'Landmark',
    reference: 'Reference',
    note: 'Note',
  }[type];
}

function escXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function num(v: number): string {
  return v.toFixed(6);
}

/**
 * Export nodes, edges, and placemarks to a KML string.
 */
export function toKML(
  nodes: FiberNode[],
  edges: FiberEdge[],
  placemarks: Placemark[] = [],
): string {
  const lines: string[] = [KML_HEADER];

  // Node placemarks
  for (const n of nodes) {
    lines.push(`  <Placemark>`);
    lines.push(`    <name>${escXml(n.label)}</name>`);
    lines.push(`    <description><![CDATA[Type: ${nodeTypeToKmlName(n.type)}]]></description>`);
    lines.push(`    <Style><LineStyle><color>ffffffff</color><width>1</width></LineStyle><PolyStyle><fill>0</fill></PolyStyle></Style>`);
    lines.push(`    <ExtendedData>`);
    lines.push(`      <Data name="type"><value>${escXml(n.type)}</value></Data>`);
    lines.push(`      <Data name="nodeId"><value>${escXml(n.id)}</value></Data>`);
    lines.push(`    </ExtendedData>`);
    lines.push(`    <Point><coordinates>${num(n.lng)},${num(n.lat)},0</coordinates></Point>`);
    lines.push(`  </Placemark>`);
  }

  // Edge placemarks (lines)
  for (const e of edges) {
    const a = nodes.find((n) => n.id === e.a);
    const b = nodes.find((n) => n.id === e.b);
    if (!a || !b) continue;
    const coords = e.snapped && e.coords
      ? e.coords
      : [[a.lng, a.lat], [b.lng, b.lat]];
    const coordStr = coords
      .map(([lng, lat]) => `${num(lng)},${num(lat)},0`)
      .join(' ');
    lines.push(`  <Placemark>`);
    lines.push(`    <name>${escXml(`${a.label} → ${b.label}`)}</name>`);
    lines.push(`    <description><![CDATA[Length: ${Math.round(e.w)}m, Snapped: ${e.snapped}]]></description>`);
    lines.push(`    <Style><LineStyle><color>ff00ffff</color><width>2</width></LineStyle></Style>`);
    lines.push(`    <ExtendedData>`);
    lines.push(`      <Data name="edgeId"><value>${escXml(e.id)}</value></Data>`);
    lines.push(`      <Data name="fromNode"><value>${escXml(e.a)}</value></Data>`);
    lines.push(`      <Data name="toNode"><value>${escXml(e.b)}</value></Data>`);
    lines.push(`      <Data name="length"><value>${Math.round(e.w)}</value></Data>`);
    lines.push(`      <Data name="snapped"><value>${e.snapped}</value></Data>`);
    lines.push(`    </ExtendedData>`);
    lines.push(`    <LineString><coordinates>${coordStr}</coordinates></LineString>`);
    lines.push(`  </Placemark>`);
  }

  // Placemark placemarks
  for (const p of placemarks) {
    lines.push(`  <Placemark>`);
    lines.push(`    <name>${escXml(p.label)}</name>`);
    lines.push(`    <description><![CDATA[Type: ${placemarkTypeToKmlName(p.type as PlacemarkType)}]]></description>`);
    lines.push(`    <Style><IconStyle><color>ff7fffff</color></IconStyle></Style>`);
    lines.push(`    <ExtendedData>`);
    lines.push(`      <Data name="type"><value>placemark-${escXml(p.type)}</value></Data>`);
    lines.push(`    </ExtendedData>`);
    lines.push(`    <Point><coordinates>${num(p.lng)},${num(p.lat)},0</coordinates></Point>`);
    lines.push(`  </Placemark>`);
  }

  lines.push(KML_FOOTER);
  return lines.join('\n');
}

/**
 * Export to KMZ (ZIP containing KML). Returns a Blob ready for download.
 */
export async function toKMZ(
  nodes: FiberNode[],
  edges: FiberEdge[],
  placemarks: Placemark[] = [],
): Promise<Blob> {
  const JSZip = (await import('jszip')).default;
  const kml = toKML(nodes, edges, placemarks);
  const zip = new JSZip();
  zip.file('doc.kml', kml);
  return await zip.generateAsync({ type: 'blob' });
}

// ═══ File type helpers ═══

export const FILE_EXTENSIONS = {
  geojson: ['.geojson', '.json', '.geojson.txt'],
  kml: ['.kml'],
  kmz: ['.kmz'],
  csv: ['.csv'],
} as const;

export const FILE_LABELS = {
  geojson: 'GeoJSON',
  kml: 'KML',
  kmz: 'KMZ',
  csv: 'CSV',
} as const;

/** Detect file type from filename extension. */
export function detectFileType(filename: string): 'geojson' | 'kml' | 'kmz' | 'csv' | null {
  const lower = filename.toLowerCase();
  for (const ext of FILE_EXTENSIONS.kmz) if (lower.endsWith(ext)) return 'kmz';
  for (const ext of FILE_EXTENSIONS.kml) if (lower.endsWith(ext)) return 'kml';
  for (const ext of FILE_EXTENSIONS.geojson) if (lower.endsWith(ext)) return 'geojson';
  for (const ext of FILE_EXTENSIONS.csv) if (lower.endsWith(ext)) return 'csv';
  // Fallback: detect by content
  return null;
}

/** Detect file type by sniffing file content. */
export function detectFileByContent(content: string): 'geojson' | 'kml' | 'csv' | null {
  const trimmed = content.trim().slice(0, 500);
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const d = JSON.parse(trimmed);
      if (d.type === 'FeatureCollection' || d.type === 'Feature') return 'geojson';
    } catch {
      // not JSON
    }
  }
  if (trimmed.toLowerCase().includes('<kml') || trimmed.toLowerCase().includes('<!entity') || trimmed.toLowerCase().includes('<placemark')) {
    return 'kml';
  }
  const lines = trimmed.split(/\r?\n/);
  if (lines.length >= 1) {
    const header = lines[0].toLowerCase();
    if (header.includes('lat') && header.includes('lng')) return 'csv';
  }
  return null;
}

/**
 * Read a File object and resolve to text or ArrayBuffer based on type.
 * Returns { text } for KML/GeoJSON/CSV, { buffer } for KMZ.
 */
export async function readFileAs(file: File): Promise<{ text?: string; buffer?: ArrayBuffer }> {
  if (file.name.toLowerCase().endsWith('.kmz')) {
    const buffer = await file.arrayBuffer();
    return { buffer };
  }
  const text = await file.text();
  return { text };
}

/**
 * Parse an imported file and return the internal model.
 */
export async function parseImportFile(
  file: File,
): Promise<ImportResult> {
  const ext = detectFileType(file.name);
  let result: ImportResult;

  if (ext === 'kmz') {
    const { buffer } = await readFileAs(file);
    result = await importKMZ(buffer!);
  } else {
    const { text } = await readFileAs(file);
    if (ext === 'geojson') {
      result = importGeoJSON(text!);
    } else if (ext === 'kml') {
      result = importKML(text!);
    } else if (ext === 'csv') {
      result = importCSV(text!);
    } else {
      // Try to detect by content
      const detected = detectFileByContent(text!);
      if (detected === 'geojson') result = importGeoJSON(text!);
      else if (detected === 'kml') result = importKML(text!);
      else if (detected === 'csv') result = importCSV(text!);
      else {
        result = { nodes: [], edges: [], placemarks: [], warnings: [`Unknown file type: ${file.name}`] };
      }
    }
  }

  return result;
}
