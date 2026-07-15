import { useState } from 'react';

export interface MapLayerVisibility {
  showRoadEdge: boolean;
  showRoadNode: boolean;
  showGeometry: boolean;
  showLabels: boolean;
  showNodeId: boolean;
  showEdgeId: boolean;
  showDeadEnd: boolean;
  showOneWay: boolean;
  showConnectedComponents: boolean;
  showDegreeHeatmap: boolean;
  showBoundingBox: boolean;
  showRadius: boolean;
  showShortestPath: boolean;
}

export const DEFAULT_LAYER_VISIBILITY: MapLayerVisibility = {
  showRoadEdge: true,
  showRoadNode: true,
  showGeometry: true,
  showLabels: false,
  showNodeId: false,
  showEdgeId: false,
  showDeadEnd: true,
  showOneWay: true,
  showConnectedComponents: false,
  showDegreeHeatmap: false,
  showBoundingBox: false,
  showRadius: false,
  showShortestPath: true,
};

export function useMapLayers() {
  const [visibility, setVisibility] = useState<MapLayerVisibility>(DEFAULT_LAYER_VISIBILITY);

  const toggle = (key: keyof MapLayerVisibility) => {
    setVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const [opacity, setOpacity] = useState(0.35);
  const [nodeSize, setNodeSize] = useState(2);
  const [edgeWidth, setEdgeWidth] = useState(1);

  return { visibility, toggle, opacity, setOpacity, nodeSize, setNodeSize, edgeWidth, setEdgeWidth };
}
