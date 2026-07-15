/**
 * Minimal typed GeoJSON structures matching what the parser needs.
 * We intentionally do not model the full GeoJSON spec — only Point & LineString,
 * since that is all road_nodes.geojson / road_edges_cleaned.geojson use.
 */

export interface RawPointGeometry {
  type: 'Point';
  coordinates: [number, number];
}

export interface RawLineStringGeometry {
  type: 'LineString';
  coordinates: [number, number][];
}

export type RawGeometry = RawPointGeometry | RawLineStringGeometry;

export interface RawFeature<G extends RawGeometry = RawGeometry> {
  type: 'Feature';
  properties: Record<string, unknown> | null;
  geometry: G | null;
  bbox?: number[];
}

export interface RawFeatureCollection<G extends RawGeometry = RawGeometry> {
  type: 'FeatureCollection';
  name?: string;
  bbox?: number[];
  features: RawFeature<G>[];
}

export type RawNodeFeatureCollection = RawFeatureCollection<RawPointGeometry>;
export type RawEdgeFeatureCollection = RawFeatureCollection<RawLineStringGeometry>;
