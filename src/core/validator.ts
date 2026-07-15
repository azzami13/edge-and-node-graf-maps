import type {
  BoundingBox,
  EdgeRecord,
  NodeRecord,
  ValidationIssue,
  ValidationReport,
} from '../types/graph';
import { planarDistance } from './coordinate';

function issue(
  ruleId: string,
  ruleLabel: string,
  severity: ValidationIssue['severity'],
  ids: (number | string)[],
): ValidationIssue {
  return {
    ruleId,
    ruleLabel,
    severity,
    count: ids.length,
    sampleIds: ids.slice(0, 20),
  };
}

function isValidCoord(c: [number, number] | undefined | null): boolean {
  if (!c) return false;
  const [x, y] = c;
  return Number.isFinite(x) && Number.isFinite(y) && !(x === 0 && y === 0);
}

function inBoundingBox(
  latLng: [number, number],
  bbox: BoundingBox | null,
): boolean {
  if (!bbox) return true;
  const [lat, lng] = latLng;
  return (
    lat >= bbox.minLat &&
    lat <= bbox.maxLat &&
    lng >= bbox.minLng &&
    lng <= bbox.maxLng
  );
}

export interface ValidatorInput {
  nodes: NodeRecord[];
  edges: EdgeRecord[];
  /** Optional declared bbox from the source FeatureCollection, for rule 15. */
  declaredBoundingBox?: BoundingBox | null;
}

/**
 * Runs all 25 validation rules from the spec. Every rule is non-destructive
 * (read-only) and reports offending ids rather than a single boolean, so the
 * Inspector/Statistics panels can drill into specifics.
 */
export function validateGraph(input: ValidatorInput): ValidationReport {
  const { nodes, edges, declaredBoundingBox } = input;
  const issues: ValidationIssue[] = [];

  const nodeIds = nodes.map((n) => n.id);
  const nodeIdSet = new Set(nodeIds);

  // 1. Jumlah node / 2. Jumlah edge — informational counts.
  issues.push(issue('node-count', 'Jumlah Node', 'info', [nodes.length]));
  issues.push(issue('edge-count', 'Jumlah Edge', 'info', [edges.length]));

  // 3. Geometry kosong (edge)
  const emptyGeometry = edges.filter((e) => e.geometryUtm.length === 0).map((e) => e.id);
  issues.push(issue('geometry-empty', 'Geometry Kosong', 'error', emptyGeometry));

  // 4. Geometry invalid (coordinate NaN/degenerate within a LineString)
  const invalidGeometry = edges
    .filter((e) => e.geometryUtm.length > 0 && e.geometryUtm.some((c) => !isValidCoord(c)))
    .map((e) => e.id);
  issues.push(issue('geometry-invalid', 'Geometry Invalid', 'error', invalidGeometry));

  // 5. Duplicate Node (same id appearing more than once in source — resolved during
  //    topology collapse, so we check duplicate coordinates instead as a practical proxy)
  const coordKeyCount = new Map<string, number[]>();
  for (const n of nodes) {
    const key = `${n.utm[0].toFixed(3)},${n.utm[1].toFixed(3)}`;
    const list = coordKeyCount.get(key) ?? [];
    list.push(n.id);
    coordKeyCount.set(key, list);
  }
  const duplicateNodeIds = [...coordKeyCount.values()]
    .filter((ids) => ids.length > 1)
    .flatMap((ids) => ids.slice(1));
  issues.push(issue('duplicate-node', 'Duplicate Node', 'warning', duplicateNodeIds));

  // 6. Duplicate Edge (same fromNode+toNode pair, ignoring direction)
  const edgePairCount = new Map<string, number[]>();
  for (const e of edges) {
    if (e.fromNodeId === null || e.toNodeId === null) continue;
    const key = [e.fromNodeId, e.toNodeId].sort((a, b) => a - b).join('-');
    const list = edgePairCount.get(key) ?? [];
    list.push(e.id);
    edgePairCount.set(key, list);
  }
  const duplicateEdgeIds = [...edgePairCount.values()]
    .filter((ids) => ids.length > 1)
    .flatMap((ids) => ids.slice(1));
  issues.push(issue('duplicate-edge', 'Duplicate Edge', 'warning', duplicateEdgeIds));

  // 10 / 11. Edge tanpa From/To Node
  const edgeNoFrom = edges.filter((e) => e.fromNodeId === null).map((e) => e.id);
  const edgeNoTo = edges.filter((e) => e.toNodeId === null).map((e) => e.id);
  issues.push(issue('edge-no-from', 'Edge tanpa From Node', 'error', edgeNoFrom));
  issues.push(issue('edge-no-to', 'Edge tanpa To Node', 'error', edgeNoTo));

  // 7 / 8. Orphan Node / Orphan Edge
  const referencedNodeIds = new Set<number>();
  for (const e of edges) {
    if (e.fromNodeId !== null) referencedNodeIds.add(e.fromNodeId);
    if (e.toNodeId !== null) referencedNodeIds.add(e.toNodeId);
  }
  const orphanNodes = nodes.filter((n) => !referencedNodeIds.has(n.id)).map((n) => n.id);
  const orphanEdges = edges
    .filter(
      (e) =>
        (e.fromNodeId !== null && !nodeIdSet.has(e.fromNodeId)) ||
        (e.toNodeId !== null && !nodeIdSet.has(e.toNodeId)),
    )
    .map((e) => e.id);
  issues.push(issue('orphan-node', 'Orphan Node', 'warning', orphanNodes));
  issues.push(issue('orphan-edge', 'Orphan Edge', 'warning', orphanEdges));

  // 9. Node tidak memiliki koneksi (degree 0, computed post-hoc from referencedNodeIds)
  const disconnectedNodes = nodes.filter((n) => !referencedNodeIds.has(n.id)).map((n) => n.id);
  issues.push(issue('node-no-connection', 'Node Tidak Memiliki Koneksi', 'warning', disconnectedNodes));

  // 12. Self Loop
  const selfLoops = edges
    .filter((e) => e.fromNodeId !== null && e.fromNodeId === e.toNodeId)
    .map((e) => e.id);
  issues.push(issue('self-loop', 'Self Loop', 'warning', selfLoops));

  // 13. Edge panjang 0 meter
  const zeroLength = edges.filter((e) => e.lengthM <= 0).map((e) => e.id);
  issues.push(issue('zero-length-edge', 'Edge Panjang 0 Meter', 'warning', zeroLength));

  // 14. Coordinate invalid (node level)
  const invalidNodeCoords = nodes.filter((n) => !isValidCoord(n.utm)).map((n) => n.id);
  issues.push(issue('coordinate-invalid', 'Coordinate Invalid', 'error', invalidNodeCoords));

  // 15. Coordinate di luar bounding box (only checked if a declared bbox exists)
  const outOfBbox = declaredBoundingBox
    ? nodes.filter((n) => !inBoundingBox(n.latLng, declaredBoundingBox)).map((n) => n.id)
    : [];
  issues.push(issue('coordinate-out-of-bbox', 'Coordinate di Luar Bounding Box', 'warning', outOfBbox));

  // 18. Dead End (degree === 1, computed from adjacency-agnostic edge count)
  const degreeCount = new Map<number, number>();
  for (const e of edges) {
    if (e.fromNodeId !== null) degreeCount.set(e.fromNodeId, (degreeCount.get(e.fromNodeId) ?? 0) + 1);
    if (e.toNodeId !== null) degreeCount.set(e.toNodeId, (degreeCount.get(e.toNodeId) ?? 0) + 1);
  }
  const deadEnds = [...degreeCount.entries()].filter(([, d]) => d === 1).map(([id]) => id);
  issues.push(issue('dead-end', 'Dead End', 'info', deadEnds));

  // 19-21. Average / Max / Min Degree
  const degrees = [...degreeCount.values()];
  const avgDegree = degrees.length ? degrees.reduce((a, b) => a + b, 0) / degrees.length : 0;
  const maxDegree = degrees.length ? Math.max(...degrees) : 0;
  const minDegree = degrees.length ? Math.min(...degrees) : 0;
  issues.push(issue('average-degree', 'Average Degree', 'info', [Number(avgDegree.toFixed(2))]));
  issues.push(issue('maximum-degree', 'Maximum Degree', 'info', [maxDegree]));
  issues.push(issue('minimum-degree', 'Minimum Degree', 'info', [minDegree]));

  // 22 / 23. One Way / Two Way count
  const oneWayCount = edges.filter((e) => e.oneWay).length;
  const twoWayCount = edges.length - oneWayCount;
  issues.push(issue('one-way-count', 'One Way Count', 'info', [oneWayCount]));
  issues.push(issue('two-way-count', 'Two Way Count', 'info', [twoWayCount]));

  // 24. Vehicle Accessible Count
  const vehicleAccessibleCount = edges.filter((e) => e.vehicleAccessible).length;
  issues.push(issue('vehicle-accessible-count', 'Vehicle Accessible Count', 'info', [vehicleAccessibleCount]));

  // 25. Sakoci Allowed Count
  const sakociAllowedCount = edges.filter((e) => e.sakociAllowed).length;
  issues.push(issue('sakoci-allowed-count', 'Sakoci Allowed Count', 'info', [sakociAllowedCount]));

  // 16 / 17. Graph terputus / Connected Component — flagged as informational here;
  // actual component computation lives in graphBuilder (needs adjacency), the report
  // only signals whether more than one component exists once graph is built. This is
  // filled in by the caller (see useGraph hook) via `attachComponentIssue`.

  // Extra sanity: geometry length vs declared length_m mismatch (supports rule 13/4 together)
  const lengthMismatch = edges
    .filter((e) => {
      if (e.geometryUtm.length < 2) return false;
      let total = 0;
      for (let i = 1; i < e.geometryUtm.length; i += 1) {
        total += planarDistance(e.geometryUtm[i - 1], e.geometryUtm[i]);
      }
      return Math.abs(total - e.lengthM) > Math.max(1, e.lengthM * 0.05);
    })
    .map((e) => e.id);
  issues.push(issue('geometry-length-mismatch', 'Geometry Length vs length_m Mismatch', 'warning', lengthMismatch));

  const totalErrors = issues.filter((i) => i.severity === 'error').reduce((a, i) => a + i.count, 0);
  const totalWarnings = issues.filter((i) => i.severity === 'warning').reduce((a, i) => a + i.count, 0);

  return {
    issues,
    generatedAt: Date.now(),
    totalErrors,
    totalWarnings,
  };
}

/** Appends the connected-component related issues (16/17) once the graph is built. */
export function attachComponentIssues(
  report: ValidationReport,
  componentCount: number,
): ValidationReport {
  const extra: ValidationIssue[] = [
    issue('connected-component-count', 'Connected Component', 'info', [componentCount]),
    issue(
      'graph-disconnected',
      'Graph Terputus',
      componentCount > 1 ? 'warning' : 'info',
      [componentCount],
    ),
  ];
  return {
    ...report,
    issues: [...report.issues, ...extra],
  };
}
