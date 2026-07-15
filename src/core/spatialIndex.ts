import type { LatLng, NodeRecord } from '../types/graph';
import { haversineDistance } from './coordinate';

/**
 * Simple uniform grid spatial index over WGS84 lat/lng nodes.
 * Sufficient for medium-scale graphs (thousands to low tens-of-thousands of nodes)
 * without pulling in a full R-tree dependency. Cell size is chosen in degrees,
 * approximated from a target meter size at the graph's average latitude.
 */
export class SpatialIndex {
  private cellSizeDeg: number;
  private grid = new Map<string, NodeRecord[]>();

  constructor(nodes: NodeRecord[], targetCellMeters = 1000) {
    const avgLat = nodes.length
      ? nodes.reduce((s, n) => s + n.latLng[0], 0) / nodes.length
      : 0;
    const metersPerDegree = 111320 * Math.cos((avgLat * Math.PI) / 180);
    this.cellSizeDeg = metersPerDegree > 0 ? targetCellMeters / metersPerDegree : 0.01;

    for (const node of nodes) {
      const key = this.cellKey(node.latLng);
      const list = this.grid.get(key);
      if (list) list.push(node);
      else this.grid.set(key, [node]);
    }
  }

  private cellKey(latLng: LatLng): string {
    const cx = Math.floor(latLng[1] / this.cellSizeDeg);
    const cy = Math.floor(latLng[0] / this.cellSizeDeg);
    return `${cx}:${cy}`;
  }

  /** Returns all nodes within `radiusMeters` of `center`. */
  queryRadius(center: LatLng, radiusMeters: number): NodeRecord[] {
    const cellSpan = Math.ceil(radiusMeters / (this.cellSizeDeg * 111320)) + 1;
    const cx = Math.floor(center[1] / this.cellSizeDeg);
    const cy = Math.floor(center[0] / this.cellSizeDeg);

    const result: NodeRecord[] = [];
    for (let dx = -cellSpan; dx <= cellSpan; dx += 1) {
      for (let dy = -cellSpan; dy <= cellSpan; dy += 1) {
        const key = `${cx + dx}:${cy + dy}`;
        const bucket = this.grid.get(key);
        if (!bucket) continue;
        for (const node of bucket) {
          if (haversineDistance(center, node.latLng) <= radiusMeters) {
            result.push(node);
          }
        }
      }
    }
    return result;
  }
}
