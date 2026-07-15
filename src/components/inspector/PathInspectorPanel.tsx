import type { PathResult } from '../../types/graph';
import type { PlaybackStatus } from '../../hooks/useDijkstraRunner';
import { formatMeters, formatMs, formatNumber } from '../../utils/format';

interface PathInspectorPanelProps {
  pickMode: 'start' | 'end' | null;
  onPickModeChange: (mode: 'start' | 'end' | null) => void;
  startNodeId: number | null;
  endNodeId: number | null;
  onRun: () => void;
  result: PathResult | null;
  playbackStatus: PlaybackStatus;
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
  stepIndex: number;
  totalSteps: number;
}

export function PathInspectorPanel(props: PathInspectorPanelProps) {
  const {
    pickMode,
    onPickModeChange,
    startNodeId,
    endNodeId,
    onRun,
    result,
    playbackStatus,
    onPlay,
    onPause,
    onReset,
    stepIndex,
    totalSteps,
  } = props;

  return (
    <div className="border-b border-slate-800 p-3">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        Path Inspector
      </h3>
      <div className="mb-2 flex gap-1.5">
        <button
          type="button"
          onClick={() => onPickModeChange(pickMode === 'start' ? null : 'start')}
          className={`flex-1 rounded px-2 py-1.5 text-[11px] ${
            pickMode === 'start' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
          }`}
        >
          {startNodeId !== null ? `Start: #${startNodeId}` : 'Select Start Node'}
        </button>
        <button
          type="button"
          onClick={() => onPickModeChange(pickMode === 'end' ? null : 'end')}
          className={`flex-1 rounded px-2 py-1.5 text-[11px] ${
            pickMode === 'end' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
          }`}
        >
          {endNodeId !== null ? `End: #${endNodeId}` : 'Select Destination Node'}
        </button>
      </div>

      <button
        type="button"
        disabled={startNodeId === null || endNodeId === null}
        onClick={onRun}
        className="w-full rounded bg-indigo-600 px-2 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
      >
        Run Dijkstra
      </button>

      {result && (
        <>
          <div className="mt-3 flex gap-1.5">
            <button
              type="button"
              onClick={playbackStatus === 'playing' ? onPause : onPlay}
              className="flex-1 rounded bg-slate-800 px-2 py-1.5 text-[11px] text-slate-200 hover:bg-slate-700"
            >
              {playbackStatus === 'playing' ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={onReset}
              className="flex-1 rounded bg-slate-800 px-2 py-1.5 text-[11px] text-slate-200 hover:bg-slate-700"
            >
              Reset
            </button>
          </div>
          <div className="mt-1 text-[10px] text-slate-500">
            Step {stepIndex + 1} / {totalSteps}
          </div>

          <div className="mt-2 space-y-1 text-xs">
            <Row label="Found" value={result.found ? 'Ya' : 'Tidak'} />
            <Row label="Total Distance" value={formatMeters(result.totalDistance)} />
            <Row label="Total Edge" value={String(result.edgePath.length)} />
            <Row label="Total Node" value={String(result.nodePath.length)} />
            <Row label="Execution Time" value={formatMs(result.executionTimeMs)} />
            <Row label="Visited Node" value={formatNumber(result.visitedNodeCount, 0)} />
          </div>

          <details className="mt-2 rounded border border-slate-800 bg-slate-900/60 p-2">
            <summary className="cursor-pointer text-[11px] text-slate-400">
              List Node ({result.nodePath.length})
            </summary>
            <div className="mt-1 max-h-24 overflow-y-auto text-[10px] text-slate-400">
              {result.nodePath.join(', ') || '—'}
            </div>
          </details>
          <details className="mt-1 rounded border border-slate-800 bg-slate-900/60 p-2">
            <summary className="cursor-pointer text-[11px] text-slate-400">
              List Edge ({result.edgePath.length})
            </summary>
            <div className="mt-1 max-h-24 overflow-y-auto text-[10px] text-slate-400">
              {result.edgePath.join(', ') || '—'}
            </div>
          </details>
        </>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-slate-400">{label}</span>
      <span className="font-mono text-slate-200">{value}</span>
    </div>
  );
}
