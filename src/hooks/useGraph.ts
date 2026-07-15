import { useMemo } from 'react';
import { buildGraph } from '../core/graphBuilder';
import { attachComponentIssues } from '../core/validator';
import { computeStatistics } from '../core/statistics';
import type { LoadedGraphData } from './useGeoJsonLoader';

export function useGraph(data: LoadedGraphData | null) {
  return useMemo(() => {
    if (!data) return null;
    const graph = buildGraph(data.nodes, data.edges);
    const report = attachComponentIssues(data.validationReport, graph.componentCount);
    const statistics = computeStatistics(graph, report);
    return { graph, report, statistics };
  }, [data]);
}
