import proj4 from 'proj4';
import type { LatLng, UtmCoord } from '../types/graph';

/**
 * Source projection observed in road_nodes.geojson / road_edges_cleaned.geojson:
 * coordinate magnitudes (~780,000 / ~9,236,000) match UTM Zone 48S (EPSG:32748),
 * consistent with Bandung, Indonesia (south hemisphere UTM zone 48).
 *
 * If the actual source CRS differs, change SOURCE_PROJ only — everything else
 * downstream (graph, dijkstra, validator) is CRS agnostic because it only uses
 * planar distance in the source projection's own units (meters).
 */
const SOURCE_PROJ =
  '+proj=utm +zone=48 +south +datum=WGS84 +units=m +no_defs +type=crs';
const TARGET_PROJ = 'WGS84';

const transformer = proj4(SOURCE_PROJ, TARGET_PROJ);

/** Cache to avoid re-projecting identical coordinates repeatedly during parse. */
const cache = new Map<string, LatLng>();

export function utmToLatLng(coord: UtmCoord): LatLng {
  const key = `${coord[0]},${coord[1]}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const [lng, lat] = transformer.forward([coord[0], coord[1]]);
  const result: LatLng = [lat, lng];
  cache.set(key, result);
  return result;
}

export function latLngToUtm(latLng: LatLng): UtmCoord {
  const [x, y] = transformer.inverse([latLng[1], latLng[0]]);
  return [x, y];
}

/** Planar Euclidean distance in source projection units (meters) — fast & sufficient for UTM. */
export function planarDistance(a: UtmCoord, b: UtmCoord): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return Math.sqrt(dx * dx + dy * dy);
}

/** Great-circle distance in meters between two WGS84 points — used for radius filter. */
export function haversineDistance(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function clearCoordinateCache(): void {
  cache.clear();
}
