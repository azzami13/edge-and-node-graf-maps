import { useMemo, useState } from 'react';
import { SpatialIndex } from '../core/spatialIndex';
import { haversineDistance } from '../core/coordinate';
import type { EdgeRecord, Graph, LatLng } from '../types/graph';

export const RADIUS_OPTIONS = [500, 1000, 1500, 2000, 3000, 5000] as const;

export function useRadiusFilter(graph: Graph | null) {
  const [enabled, setEnabled] = useState(false);
  const [markerPosition, setMarkerPosition] = useState<LatLng | null>(null);
  const [radiusMeters, setRadiusMeters] = useState<number>(1000);

  const spatialIndex = useMemo(() => {
    if (!graph) return null;
    return new SpatialIndex([...graph.nodes.values()]);
  }, [graph]);

  const filteredNodeIds = useMemo(() => {
    if (!enabled || !spatialIndex || !markerPosition) return null;
    const nodes = spatialIndex.queryRadius(markerPosition, radiusMeters);
    return new Set(nodes.map((n) => n.id));
  }, [enabled, spatialIndex, markerPosition, radiusMeters]);

  const filterEdges = (edges: EdgeRecord[]): EdgeRecord[] => {
    if (!filteredNodeIds) return edges;
    return edges.filter(
      (e) =>
        (e.fromNodeId !== null && filteredNodeIds.has(e.fromNodeId)) ||
        (e.toNodeId !== null && filteredNodeIds.has(e.toNodeId)),
    );
  };

  const distanceToMarker = (latLng: LatLng): number | null =>
    markerPosition ? haversineDistance(markerPosition, latLng) : null;

  return {
    enabled,
    setEnabled,
    markerPosition,
    setMarkerPosition,
    radiusMeters,
    setRadiusMeters,
    filteredNodeIds,
    filterEdges,
    distanceToMarker,
  };
}
