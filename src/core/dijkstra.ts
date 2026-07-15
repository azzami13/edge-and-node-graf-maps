import type { DijkstraStep, Graph, PathResult } from '../types/graph';
import { PriorityQueue } from './priorityQueue';

/**
 * Runs Dijkstra's algorithm from startNodeId to endNodeId over the graph's
 * directed adjacency list (which already respects one-way restrictions).
 * Built entirely from scratch (custom binary heap) — no graph library used.
 *
 * Always runs to completion synchronously and records every visit/relax event
 * into `steps`, so the UI layer can replay the traversal for animation without
 * re-running the algorithm (see architecture notes: playback-from-history strategy).
 */
export function runDijkstra(
  graph: Graph,
  startNodeId: number,
  endNodeId: number,
): PathResult {
  const t0 = performance.now();
  const steps: DijkstraStep[] = [];

  const dist = new Map<number, number>();
  const prevNode = new Map<number, number>();
  const prevEdge = new Map<number, number>();
  const finalized = new Set<number>();

  dist.set(startNodeId, 0);
  const pq = new PriorityQueue<number>();
  pq.push(startNodeId, 0);

  let visitedNodeCount = 0;

  while (!pq.isEmpty()) {
    const current = pq.pop() as number;
    if (finalized.has(current)) continue;
    finalized.add(current);
    visitedNodeCount += 1;
    steps.push({ type: 'visit-node', nodeId: current, distance: dist.get(current) });

    if (current === endNodeId) break;

    const neighbours = graph.adjacency.get(current) ?? [];
    for (const edge of neighbours) {
      if (finalized.has(edge.toNodeId)) continue;
      const candidate = (dist.get(current) ?? Infinity) + edge.weight;
      const known = dist.get(edge.toNodeId) ?? Infinity;

      steps.push({ type: 'relax-edge', edgeId: edge.edgeId, nodeId: edge.toNodeId, distance: candidate });

      if (candidate < known) {
        dist.set(edge.toNodeId, candidate);
        prevNode.set(edge.toNodeId, current);
        prevEdge.set(edge.toNodeId, edge.edgeId);
        pq.push(edge.toNodeId, candidate);
        steps.push({ type: 'finalize-node', nodeId: edge.toNodeId, distance: candidate });
      }
    }
  }

  const found = dist.has(endNodeId);
  const nodePath: number[] = [];
  const edgePath: number[] = [];

  if (found) {
    let cursor: number | undefined = endNodeId;
    while (cursor !== undefined) {
      nodePath.unshift(cursor);
      const e = prevEdge.get(cursor);
      if (e !== undefined) edgePath.unshift(e);
      cursor = prevNode.get(cursor);
    }
  }

  const t1 = performance.now();

  return {
    found,
    startNodeId,
    endNodeId,
    totalDistance: found ? (dist.get(endNodeId) as number) : Infinity,
    nodePath,
    edgePath,
    visitedNodeCount,
    executionTimeMs: t1 - t0,
    steps,
  };
}
