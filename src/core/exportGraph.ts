import type { EdgeRecord, GraphStatistics, NodeRecord } from '../types/graph';

export function exportVisibleGraphAsGeoJson(
  nodes: NodeRecord[],
  edges: EdgeRecord[],
): string {
  const nodeFeatures = nodes.map((n) => ({
    type: 'Feature' as const,
    properties: { node_id: n.id, degree: n.degree, ...n.rawProperties },
    geometry: { type: 'Point' as const, coordinates: [n.latLng[1], n.latLng[0]] },
  }));

  const edgeFeatures = edges.map((e) => ({
    type: 'Feature' as const,
    properties: {
      edge_id: e.id,
      from_node_id: e.fromNodeId,
      to_node_id: e.toNodeId,
      length_m: e.lengthM,
      cost: e.cost,
      reverse_cost: e.reverseCost,
      one_way: e.oneWay,
      name: e.name,
      highway: e.highway,
    },
    geometry: {
      type: 'LineString' as const,
      coordinates: e.geometryLatLng.map(([lat, lng]) => [lng, lat]),
    },
  }));

  const fc = {
    type: 'FeatureCollection' as const,
    name: 'cimitage_graph_inspector_export',
    features: [...nodeFeatures, ...edgeFeatures],
  };

  return JSON.stringify(fc, null, 2);
}

function csvEscape(value: unknown): string {
  const s = String(value ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportStatisticsAsCsv(stats: GraphStatistics): string {
  const rows: [string, string | number][] = [
    ['Total Node', stats.totalNode],
    ['Total Edge', stats.totalEdge],
    ['Dead End', stats.deadEndCount],
    ['Connected Component', stats.connectedComponentCount],
    ['Average Degree', stats.averageDegree.toFixed(3)],
    ['Maximum Degree', stats.maximumDegree],
    ['Minimum Degree', stats.minimumDegree],
    ['Graph Density', stats.graphDensity.toFixed(6)],
    ['Graph Length (m)', stats.graphLengthMeters.toFixed(2)],
    ['One Way', stats.oneWayCount],
    ['Two Way', stats.twoWayCount],
    ['Geometry Missing', stats.geometryMissingCount],
    ['Geometry Invalid', stats.geometryInvalidCount],
    ['Orphan Node', stats.orphanNodeCount],
    ['Orphan Edge', stats.orphanEdgeCount],
    [
      'Bounding Box',
      stats.boundingBox
        ? `${stats.boundingBox.minLat},${stats.boundingBox.minLng},${stats.boundingBox.maxLat},${stats.boundingBox.maxLng}`
        : 'N/A',
    ],
  ];

  const header = 'Metric,Value';
  const body = rows.map(([k, v]) => `${csvEscape(k)},${csvEscape(v)}`).join('\n');
  return `${header}\n${body}`;
}

export function downloadTextFile(content: string, fileName: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
