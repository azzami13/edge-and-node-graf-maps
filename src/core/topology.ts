import type {
  RawEdgeFeatureCollection,
  RawNodeFeatureCollection,
} from '../types/geojson';
import type { EdgeRecord, NodeRecord, UtmCoord } from '../types/graph';
import { utmToLatLng } from './coordinate';

function toNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toStringOrNull(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return String(value);
}

function isYesLike(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  const s = String(value).toLowerCase();
  return s === 'yes' || s === 'true' || s === '1';
}

interface VertexRow {
  edgeId: number;
  nodeId: number;
  vertexPos: number;
  utm: UtmCoord;
  rawProperties: Record<string, unknown>;
}

/**
 * road_nodes.geojson stores one feature per (edge endpoint) vertex, not one row per
 * unique intersection. Multiple edges meeting at the same physical point share the
 * same `node_id`. This function collapses that into unique NodeRecord[] and produces
 * a lookup of edgeId -> {fromNodeId, toNodeId} for the edge builder.
 */
export interface TopologyResult {
  nodes: NodeRecord[];
  edgeEndpoints: Map<number, { fromNodeId: number | null; toNodeId: number | null }>;
  orphanVertexCount: number;
}

export function resolveTopology(nodeFc: RawNodeFeatureCollection): TopologyResult {
  const vertexRows: VertexRow[] = [];

  for (const feature of nodeFc.features) {
    const props = feature.properties ?? {};
    const geom = feature.geometry;
    if (!geom || geom.type !== 'Point') continue;

    const nodeId = toNumber(props.node_id, NaN);
    const edgeId = toNumber(props.edge_id, NaN);
    const vertexPos = toNumber(props.vertex_pos, NaN);

    if (Number.isNaN(nodeId) || Number.isNaN(edgeId)) continue;

    vertexRows.push({
      edgeId,
      nodeId,
      vertexPos,
      utm: [geom.coordinates[0], geom.coordinates[1]],
      rawProperties: props,
    });
  }

  // Collapse to unique nodes by node_id (first occurrence wins for coordinate/props).
  const nodeMap = new Map<number, NodeRecord>();
  for (const row of vertexRows) {
    if (!nodeMap.has(row.nodeId)) {
      const latLng = utmToLatLng(row.utm);
      if (nodeMap.size === 0) {
        console.log('--- DEBUG NODE 1 ---');
        console.log('First Node ID:', row.nodeId);
        console.log('latLng:', JSON.stringify(latLng));
        console.log('--------------------');
      }
      nodeMap.set(row.nodeId, {
        id: row.nodeId,
        utm: row.utm,
        latLng: latLng,
        rawProperties: row.rawProperties,
        degree: 0,
      });
    }
  }

  // Derive from/to per edge: vertexPos === 0 -> from, vertexPos === -1 -> to.
  // If an edge has more than 2 vertex rows (shouldn't happen per current schema),
  // we take the min vertexPos !== -1 as "from" and the -1 row as "to"; if no -1
  // exists we fall back to the max vertexPos row.
  const byEdge = new Map<number, VertexRow[]>();
  for (const row of vertexRows) {
    const list = byEdge.get(row.edgeId) ?? [];
    list.push(row);
    byEdge.set(row.edgeId, list);
  }

  const edgeEndpoints = new Map<
    number,
    { fromNodeId: number | null; toNodeId: number | null }
  >();
  let orphanVertexCount = 0;

  for (const [edgeId, rows] of byEdge) {
    const fromRow = rows.find((r) => r.vertexPos === 0);
    const toRow = rows.find((r) => r.vertexPos === -1);
    if (!fromRow || !toRow) orphanVertexCount += 1;
    edgeEndpoints.set(edgeId, {
      fromNodeId: fromRow?.nodeId ?? null,
      toNodeId: toRow?.nodeId ?? null,
    });
  }

  return {
    nodes: [...nodeMap.values()],
    edgeEndpoints,
    orphanVertexCount,
  };
}

export function buildEdgeRecords(
  edgeFc: RawEdgeFeatureCollection,
  edgeEndpoints: Map<number, { fromNodeId: number | null; toNodeId: number | null }>,
): EdgeRecord[] {
  const edges: EdgeRecord[] = [];

  for (const feature of edgeFc.features) {
    const props = feature.properties ?? {};
    const geom = feature.geometry;

    const edgeId = toNumber(props.edge_id, NaN);
    if (Number.isNaN(edgeId)) continue;

    const geometryUtm: UtmCoord[] =
      geom && geom.type === 'LineString'
        ? geom.coordinates.map((c) => [c[0], c[1]] as UtmCoord)
        : [];

    const geometryLatLng = geometryUtm.map(utmToLatLng);

    if (edgeId === 2) {
      console.log('--- DEBUG EDGE 2 ---');
      console.log('Edge ID:', edgeId);
      console.log('geometryUtm:', JSON.stringify(geometryUtm));
      console.log('geometryLatLng:', JSON.stringify(geometryLatLng));
      console.log('--------------------');
    }

    const endpoints = edgeEndpoints.get(edgeId) ?? {
      fromNodeId: null,
      toNodeId: null,
    };

    const reverseCost = toNumber(props.reverse_cost, -1);

    edges.push({
      id: edgeId,
      fromNodeId: endpoints.fromNodeId,
      toNodeId: endpoints.toNodeId,
      lengthM: toNumber(props.length_m, 0),
      cost: toNumber(props.cost, 0),
      reverseCost,
      oneWay: reverseCost < 0 || isYesLike(props.oneway),
      sakociAllowed: toNumber(props.sakoci_allowed, 0) === 1,
      vehicleAccessible: !(
        toStringOrNull(props.motor_vehicle) === 'no' ||
        toStringOrNull(props.access) === 'no'
      ),
      name: toStringOrNull(props.name),
      highway: toStringOrNull(props.highway),
      geometryUtm,
      geometryLatLng: geometryUtm.map(utmToLatLng),
      rawProperties: props,
    });
  }

  return edges;
}
