// ═══════════════════════════════════════════════
//  GEO-FIBER ui — shared project-import/export helpers
//  Used by ExportMenu (bottom toolbar) and MenuBar (File ▸ Export/Import).
// ═══════════════════════════════════════════════
import { usePlanner } from './store';
import {
  toGeoJSON,
  toKML,
  toKMZ,
  toCSV,
  reportText,
  download,
  parseImportFile,
  EXPORT_NAMES,
  type ImportResult,
} from '@geofiber/core';

export function useExports() {
  const { nodes, edges, placemarks, sessionId } = usePlanner();

  // ── Exports ──────────────────────────────────────

  const geojson = () => {
    if (!nodes.length && !edges.length) return;
    download(
      EXPORT_NAMES.geojson,
      JSON.stringify(toGeoJSON(nodes, edges, placemarks), null, 2),
      'application/json',
    );
  };

  const kml = () => {
    if (!nodes.length && !edges.length) return;
    download(
      EXPORT_NAMES.kml,
      toKML(nodes, edges, placemarks),
      'application/vnd.google-earth.kml+xml',
    );
  };

  const kmz = async () => {
    if (!nodes.length && !edges.length) return;
    const blob = await toKMZ(nodes, edges, placemarks);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = EXPORT_NAMES.kmz;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const csv = () => {
    if (!nodes.length && !edges.length) return;
    download(EXPORT_NAMES.csv, toCSV(nodes, edges, placemarks), 'text/csv');
  };

  const report = () => {
    download(
      EXPORT_NAMES.report,
      reportText(nodes, edges, sessionId, placemarks),
      'text/plain',
    );
  };

  // ── Imports ──────────────────────────────────────

  /** Parse an uploaded file and return the internal model. */
  const importFile = async (file: File): Promise<ImportResult> => {
    return await parseImportFile(file);
  };

  return {
    // exports
    geojson,
    kml,
    kmz,
    csv,
    report,
    // imports
    importFile,
  };
}
