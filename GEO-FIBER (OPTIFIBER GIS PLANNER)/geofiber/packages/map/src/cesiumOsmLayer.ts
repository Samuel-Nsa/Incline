// ═══════════════════════════════════════════════
//  GEO-FIBER map — Cesium OSM / Overture Maps overlay
//  Cesium equivalent of osmLayer.ts's MapLibre GeoJSON sources.
//  Supports both Overpass API (GeoJSON) and Overture Maps 3D Tiles.
// ═══════════════════════════════════════════════
import * as Cesium from 'cesium';
import type { OsmFeatures } from '@geofiber/core';

/** Categories that can be toggled independently. */
export type OsmCategory = 'roads' | 'buildings' | 'poles' | 'duct';

/** Overture Maps vector dataset categories. */
export type OvertureCategory = 'buildings' | 'roads' | 'places' | 'base';

/**
 * Renders OpenStreetMap context (via Overpass) and Overture Maps 3D Tiles
 * on the Cesium globe. Toggle visibility per category with setVisible().
 */
export class OsmLayerCesium {
  private viewer: Cesium.Viewer;
  private entities: Cesium.EntityCollection;
  private entityCategories: Map<string, OsmCategory> = new Map();
  private tilesets: Map<string, Cesium.Cesium3DTileset> = new Map();
  private visibility: Map<OsmCategory, boolean> = new Map();
  private added = false;

  constructor(viewer: Cesium.Viewer) {
    this.viewer = viewer;
    this.entities = this.viewer.entities;
    for (const cat of ['roads', 'buildings', 'poles', 'duct'] as const) {
      this.visibility.set(cat, true);
    }
  }

  private ensure(): void {
    if (this.added) return;
    this.added = true;
  }

  /**
   * Render Overpass-fetched GeoJSON features (roads, buildings, poles, ducts).
   * This keeps the same data source as the original MapLibre implementation.
   */
  render(f: OsmFeatures): void {
    this.clearEntities();
    this.ensure();

    // Roads — polylines
    for (const coords of f.roads) {
      const entity = this.entities.add({
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArray(
            coords.flatMap(([lng, lat]) => [lng, lat]),
          ),
          width: 1.5,
          material: Cesium.Color.fromCssColorString('#1f3050')!,
          clampToGround: true,
        },
      });
      this.entityCategories.set(entity.id, 'roads');
    }

    // Buildings — polygons
    for (const coords of f.buildings) {
      const entity = this.entities.add({
        polygon: {
          hierarchy: Cesium.Cartesian3.fromDegreesArray(
            coords.flatMap(([lng, lat]) => [lng, lat]),
          ),
          material: Cesium.Color.fromCssColorString('#0f1d2d')!.withAlpha(0.6),
          outline: true,
          outlineColor: Cesium.Color.fromCssColorString('#182436')!,
        },
      });
      this.entityCategories.set(entity.id, 'buildings');
    }

    // Poles — points
    for (const p of f.poles) {
      const entity = this.entities.add({
        position: Cesium.Cartesian3.fromDegrees(p.lng, p.lat),
        point: {
          pixelSize: 5,
          color: Cesium.Color.fromCssColorString('#f5a623')!,
        },
      });
      this.entityCategories.set(entity.id, 'poles');
    }

    // Ducts — dashed lines
    const dashMat = new Cesium.PolylineDashMaterialProperty({
      color: Cesium.Color.fromCssColorString('#4a6fa5')!.withAlpha(0.7),
    });
    for (const coords of f.ducts) {
      const entity = this.entities.add({
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArray(
            coords.flatMap(([lng, lat]) => [lng, lat]),
          ),
          width: 1,
          material: dashMat,
        },
      });
      this.entityCategories.set(entity.id, 'duct');
    }
  }

  /**
   * Load Overture Maps 3D Tiles tileset for a given category.
   * Uses Cesium's fromUrl with the Overture tileset URL.
   * For production, a Cesium ion token may be needed for some endpoints.
   */
  async loadOvertureTileset(category: string, url: string): Promise<void> {
    this.ensure();
    try {
      const tileset = await Cesium.Cesium3DTileset.fromUrl(url);
      this.viewer.scene.primitives.add(tileset);
      // Remove any existing tileset for this category
      const existing = this.tilesets.get(category);
      if (existing) {
        this.viewer.scene.primitives.remove(existing);
      }
      this.tilesets.set(category, tileset);
    } catch (e) {
      console.warn(`Overture tileset for ${category} failed to load:`, e);
    }
  }

  setVisible(cat: OsmCategory, on: boolean): void {
    this.visibility.set(cat, on);

    // Toggle 3D tilesets for Overture categories
    const ts = this.tilesets.get(cat);
    if (ts) {
      ts.show = on;
    }

    // Toggle entity visibility by category
    if (this.added) {
      this.entities.values.forEach((entity) => {
        const entityCat = this.entityCategories.get(entity.id);
        if (entityCat === cat) {
          entity.show = on;
        }
      });
    }
  }

  /** Set visibility for an Overture Maps category (3D tilesets). */
  setOvertureVisible(cat: OvertureCategory, on: boolean): void {
    const ts = this.tilesets.get(cat);
    if (ts) {
      ts.show = on;
    }
  }

  clearEntities(): void {
    if (!this.added) return;
    this.entities.removeAll();
    this.entityCategories.clear();
  }

  clear(): void {
    this.entities.removeAll();
    this.entityCategories.clear();

    // Also destroy tilesets
    for (const [_, ts] of this.tilesets) {
      this.viewer.scene.primitives.remove(ts);
    }
    this.tilesets.clear();

    this.added = false;
  }

  destroy(): void {
    this.clear();
  }
}
