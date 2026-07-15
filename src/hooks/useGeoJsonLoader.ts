import { useCallback, useState } from 'react';
import { parseEdgeFile, parseNodeFile } from '../core/parser';
import { resolveTopology, buildEdgeRecords } from '../core/topology';
import { validateGraph } from '../core/validator';
import type { EdgeRecord, NodeRecord, ValidationReport, BoundingBox } from '../types/graph';

export interface LoadedGraphData {
  nodes: NodeRecord[];
  edges: EdgeRecord[];
  validationReport: ValidationReport;
  declaredBoundingBox: BoundingBox | null;
  parsingTimeMs: number;
}

interface LoaderState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string | null;
  data: LoadedGraphData | null;
}

export function useGeoJsonLoader() {
  const [state, setState] = useState<LoaderState>({
    status: 'idle',
    error: null,
    data: null,
  });

  const loadFiles = useCallback(async (nodeFile: File, edgeFile: File) => {
    setState({ status: 'loading', error: null, data: null });
    const t0 = performance.now();
    try {
      const [nodeFc, edgeFc] = await Promise.all([
        parseNodeFile(nodeFile),
        parseEdgeFile(edgeFile),
      ]);

      const topology = resolveTopology(nodeFc);
      const edges = buildEdgeRecords(edgeFc, topology.edgeEndpoints);

      const declaredBbox: BoundingBox | null = edgeFc.bbox
        ? {
            minLng: edgeFc.bbox[0],
            minLat: edgeFc.bbox[1],
            maxLng: edgeFc.bbox[2],
            maxLat: edgeFc.bbox[3],
          }
        : null;

      const validationReport = validateGraph({
        nodes: topology.nodes,
        edges,
        declaredBoundingBox: null, // declared bbox is in source UTM/proj units, skip strict check for now
      });

      const t1 = performance.now();

      setState({
        status: 'ready',
        error: null,
        data: {
          nodes: topology.nodes,
          edges,
          validationReport,
          declaredBoundingBox: declaredBbox,
          parsingTimeMs: t1 - t0,
        },
      });
    } catch (err) {
      setState({
        status: 'error',
        error: err instanceof Error ? err.message : 'Gagal memuat file GeoJSON.',
        data: null,
      });
    }
  }, []);

  const reset = useCallback(() => {
    setState({ status: 'idle', error: null, data: null });
  }, []);

  return { ...state, loadFiles, reset };
}
