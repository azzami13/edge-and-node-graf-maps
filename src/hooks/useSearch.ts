import { useState } from 'react';
import type { Graph, LatLng } from '../types/graph';

export interface SearchResult {
  type: 'node' | 'edge' | 'coordinate';
  id?: number;
  latLng: LatLng;
}

export function useSearch(graph: Graph | null) {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  const [notFound, setNotFound] = useState(false);

  const search = () => {
    setNotFound(false);
    if (!graph || !query.trim()) return;

    const trimmed = query.trim();

    // Coordinate search: "lat,lng"
    if (trimmed.includes(',')) {
      const parts = trimmed.split(',').map((p) => Number(p.trim()));
      if (parts.length === 2 && parts.every((p) => Number.isFinite(p))) {
        setResult({ type: 'coordinate', latLng: [parts[0], parts[1]] });
        return;
      }
    }

    const asNumber = Number(trimmed);
    if (Number.isFinite(asNumber)) {
      const node = graph.nodes.get(asNumber);
      if (node) {
        setResult({ type: 'node', id: node.id, latLng: node.latLng });
        return;
      }
      const edge = graph.edges.get(asNumber);
      if (edge && edge.geometryLatLng.length > 0) {
        const mid = edge.geometryLatLng[Math.floor(edge.geometryLatLng.length / 2)];
        setResult({ type: 'edge', id: edge.id, latLng: mid });
        return;
      }
    }

    setResult(null);
    setNotFound(true);
  };

  return { query, setQuery, search, result, notFound };
}
