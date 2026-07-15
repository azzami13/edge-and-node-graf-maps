import type { GraphStatistics } from '../../types/graph';
import { formatMeters, formatNumber } from '../../utils/format';

export function StatisticsPanel({ stats }: { stats: GraphStatistics }) {
  const rows: [string, string][] = [
    ['Total Node', formatNumber(stats.totalNode, 0)],
    ['Total Edge', formatNumber(stats.totalEdge, 0)],
    ['Dead End', formatNumber(stats.deadEndCount, 0)],
    ['Connected Component', formatNumber(stats.connectedComponentCount, 0)],
    [
      'Bounding Box',
      stats.boundingBox
        ? `${stats.boundingBox.minLat.toFixed(4)}, ${stats.boundingBox.minLng.toFixed(4)} — ${stats.boundingBox.maxLat.toFixed(4)}, ${stats.boundingBox.maxLng.toFixed(4)}`
        : 'N/A',
    ],
    ['Average Degree', formatNumber(stats.averageDegree, 2)],
    ['Maximum Degree', formatNumber(stats.maximumDegree, 0)],
    ['Minimum Degree', formatNumber(stats.minimumDegree, 0)],
    ['Graph Density', formatNumber(stats.graphDensity, 6)],
    ['Graph Length', formatMeters(stats.graphLengthMeters)],
    ['One Way', formatNumber(stats.oneWayCount, 0)],
    ['Two Way', formatNumber(stats.twoWayCount, 0)],
    ['Geometry Missing', formatNumber(stats.geometryMissingCount, 0)],
    ['Geometry Invalid', formatNumber(stats.geometryInvalidCount, 0)],
    ['Orphan Node', formatNumber(stats.orphanNodeCount, 0)],
    ['Orphan Edge', formatNumber(stats.orphanEdgeCount, 0)],
  ];

  return (
    <div className="space-y-1 text-xs">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        Graph Statistics
      </h3>
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-2 border-b border-slate-800/60 py-1">
          <span className="text-slate-400">{label}</span>
          <span className="text-right font-mono text-slate-200">{value}</span>
        </div>
      ))}
    </div>
  );
}
