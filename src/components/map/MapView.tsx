import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import { MapRenderer } from './mapRenderer';
import type { Graph, LatLng, PathResult } from '../../types/graph';
import type { MapLayerVisibility } from '../../hooks/useMapLayers';
import type { Selection } from '../../hooks/useSelection';

interface MapViewProps {
  graph: Graph | null;
  visibleNodeIds: Set<number> | null;
  visibleEdgeIds: Set<number> | null;
  visibility: MapLayerVisibility;
  opacity: number;
  nodeSize: number;
  edgeWidth: number;
  selection: Selection;
  onSelectNode: (id: number) => void;
  onSelectEdge: (id: number) => void;
  radiusCenter: LatLng | null;
  radiusMeters: number;
  pathResult: PathResult | null;
  visibleSteps: PathResult['steps'];
  onRendererReady?: (renderer: MapRenderer) => void;
}

export function MapView({
  graph,
  visibleNodeIds,
  visibleEdgeIds,
  visibility,
  opacity,
  nodeSize,
  edgeWidth,
  selection,
  onSelectNode,
  onSelectEdge,
  radiusCenter,
  radiusMeters,
  pathResult,
  visibleSteps,
  onRendererReady,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<MapRenderer | null>(null);

  useEffect(() => {
    if (!containerRef.current) return undefined;
    const renderer = new MapRenderer(
      containerRef.current,
      (id) => onSelectNode(id),
      (id) => onSelectEdge(id),
    );
    rendererRef.current = renderer;
    onRendererReady?.(renderer);

    return () => {
      renderer.destroy();
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!rendererRef.current || !graph) return;

    if (!(window as any).__hasLoggedIds) {
      console.log('--- DEBUG VISIBLE IDS ---');
      console.log('graph.edges.size:', graph.edges.size);
      console.log('visibleEdgeIds.size:', visibleEdgeIds?.size);
      console.log('-------------------------');
      (window as any).__hasLoggedIds = true;
    }

    rendererRef.current.render(
      graph,
      visibleNodeIds,
      visibleEdgeIds,
      visibility,
      opacity,
      nodeSize,
      edgeWidth,
      selection?.type === 'node' || selection?.type === 'edge' ? selection : null,
    );

    if (graph.boundingBox) {
      rendererRef.current.fitToBounds([
        [graph.boundingBox.minLat, graph.boundingBox.minLng],
        [graph.boundingBox.maxLat, graph.boundingBox.maxLng],
      ]);
    }
  }, [graph, visibleNodeIds, visibleEdgeIds, visibility, opacity, nodeSize, edgeWidth, selection]);

  useEffect(() => {
    rendererRef.current?.renderRadius(radiusCenter, radiusMeters, visibility.showRadius);
  }, [radiusCenter, radiusMeters, visibility.showRadius]);

  useEffect(() => {
    if (!graph || !rendererRef.current) return;
    rendererRef.current.renderShortestPath(
      graph,
      pathResult?.nodePath ?? [],
      pathResult?.edgePath ?? [],
      visibility.showShortestPath,
    );
  }, [graph, pathResult, visibility.showShortestPath]);

  useEffect(() => {
    if (!graph || !rendererRef.current) return;
    const visitedNodeIds = visibleSteps
      .filter((s) => s.type === 'visit-node' && s.nodeId !== undefined)
      .map((s) => s.nodeId as number);
    const relaxedEdgeIds = visibleSteps
      .filter((s) => s.type === 'relax-edge' && s.edgeId !== undefined)
      .map((s) => s.edgeId as number);
    rendererRef.current.renderAnimationFrame(graph, visitedNodeIds, relaxedEdgeIds);
  }, [graph, visibleSteps]);

  return <div ref={containerRef} className="h-full w-full" />;
}
