import { useCallback, useEffect, useRef, useState } from 'react';
import { runDijkstra } from '../core/dijkstra';
import type { Graph, PathResult } from '../types/graph';

export type PlaybackStatus = 'idle' | 'playing' | 'paused' | 'finished';

export function useDijkstraRunner(graph: Graph | null) {
  const [result, setResult] = useState<PathResult | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [playbackStatus, setPlaybackStatus] = useState<PlaybackStatus>('idle');
  const intervalRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const run = useCallback(
    (startNodeId: number, endNodeId: number) => {
      if (!graph) return;
      const pathResult = runDijkstra(graph, startNodeId, endNodeId);
      setResult(pathResult);
      setStepIndex(0);
      setPlaybackStatus('paused');
    },
    [graph],
  );

  const play = useCallback(() => {
    if (!result || result.steps.length === 0) return;
    setPlaybackStatus('playing');
  }, [result]);

  const pause = useCallback(() => {
    setPlaybackStatus('paused');
    clearTimer();
  }, [clearTimer]);

  const reset = useCallback(() => {
    clearTimer();
    setStepIndex(0);
    setPlaybackStatus(result ? 'paused' : 'idle');
  }, [clearTimer, result]);

  useEffect(() => {
    if (playbackStatus !== 'playing' || !result) return undefined;

    intervalRef.current = window.setInterval(() => {
      setStepIndex((prev) => {
        const next = prev + 1;
        if (next >= result.steps.length) {
          setPlaybackStatus('finished');
          clearTimer();
          return result.steps.length - 1;
        }
        return next;
      });
    }, 20);

    return () => clearTimer();
  }, [playbackStatus, result, clearTimer]);

  const visibleSteps = result ? result.steps.slice(0, stepIndex + 1) : [];

  return {
    result,
    stepIndex,
    setStepIndex,
    playbackStatus,
    visibleSteps,
    run,
    play,
    pause,
    reset,
  };
}
