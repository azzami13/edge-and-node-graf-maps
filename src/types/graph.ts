/**
 * Core domain types for the road graph.
 * These types are UI-framework agnostic and are safe to move into Cimitage main app.
 */

export type LatLng = [lat: number, lng: number];
export type UtmCoord = [x: number, y: number];

/** Raw properties bag straight from GeoJSON, kept for Inspector display / export. */
export type RawProperties = Record<string, unknown>;

export interface NodeRecord {
  /** Topological node id (from `node_id` in road_nodes.geojson). This is the graph vertex id. */
  id: number;
  /** Original UTM coordinate as parsed. */
  utm: UtmCoord;
  /** Transformed WGS84 [lat, lng] coordinate, used by Leaflet. */
  latLng: LatLng;
  /** All raw feature properties whose vertex contributed to this node (first occurrence kept). */
  rawProperties: RawProperties;
  /** Edge ids incident to this node (populated by graph builder). */
  degree: number;
}

export interface EdgeRecord {
  /** Edge id (from `edge_id`). */
  id: number;
  fromNodeId: number | null;
  toNodeId: number | null;
  lengthM: number;
  cost: number;
  reverseCost: number;
  /** true if edge cannot be traversed from `to` back to `from`. Derived from reverseCost < 0. */
  oneWay: boolean;
  sakociAllowed: boolean;
  vehicleAccessible: boolean;
  name: string | null;
  highway: string | null;
  /** Geometry as UTM coordinate list, in original digitisation order (from -> to). */
  geometryUtm: UtmCoord[];
  /** Geometry transformed to WGS84 [lat,lng] pairs, ready for Leaflet polyline. */
  geometryLatLng: LatLng[];
  rawProperties: RawProperties;
}

export interface AdjacencyEdge {
  edgeId: number;
  toNodeId: number;
  weight: number;
}

export interface Graph {
  nodes: Map<number, NodeRecord>;
  edges: Map<number, EdgeRecord>;
  /** Directed adjacency list respecting one-way restrictions — used by Dijkstra. */
  adjacency: Map<number, AdjacencyEdge[]>;
  /** Undirected adjacency (ignores one-way) — used for connectivity / component analysis. */
  undirectedAdjacency: Map<number, AdjacencyEdge[]>;
  /** Connected component id per node id (0-indexed), computed on undirected view. */
  componentOf: Map<number, number>;
  componentCount: number;
  boundingBox: BoundingBox | null;
}

export interface BoundingBox {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
}

export interface ValidationIssue {
  ruleId: string;
  ruleLabel: string;
  severity: 'info' | 'warning' | 'error';
  count: number;
  sampleIds: (number | string)[];
}

export interface ValidationReport {
  issues: ValidationIssue[];
  generatedAt: number;
  totalErrors: number;
  totalWarnings: number;
}

export interface GraphStatistics {
  totalNode: number;
  totalEdge: number;
  deadEndCount: number;
  connectedComponentCount: number;
  boundingBox: BoundingBox | null;
  averageDegree: number;
  maximumDegree: number;
  minimumDegree: number;
  graphDensity: number;
  graphLengthMeters: number;
  oneWayCount: number;
  twoWayCount: number;
  geometryMissingCount: number;
  geometryInvalidCount: number;
  orphanNodeCount: number;
  orphanEdgeCount: number;
}

export interface DijkstraStep {
  type: 'visit-node' | 'relax-edge' | 'finalize-node';
  nodeId?: number;
  edgeId?: number;
  distance?: number;
}

export interface PathResult {
  found: boolean;
  startNodeId: number;
  endNodeId: number;
  totalDistance: number;
  nodePath: number[];
  edgePath: number[];
  visitedNodeCount: number;
  executionTimeMs: number;
  steps: DijkstraStep[];
}
