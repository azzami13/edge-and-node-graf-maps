import { formatMs, formatNumber } from '../../utils/format';

export interface DebugMetrics {
  renderTimeMs: number;
  parsingTimeMs: number;
  memoryUsageMb: number | null;
  zoomLevel: number;
  visibleNode: number;
  visibleEdge: number;
  fps: number;
}

export function StatusBar({ metrics }: { metrics: DebugMetrics }) {
  const items: [string, string][] = [
    ['Render Time', formatMs(metrics.renderTimeMs)],
    ['Parsing Time', formatMs(metrics.parsingTimeMs)],
    ['Memory Usage', metrics.memoryUsageMb !== null ? `${formatNumber(metrics.memoryUsageMb, 1)} MB` : 'N/A'],
    ['Zoom Level', String(metrics.zoomLevel)],
    ['Visible Node', formatNumber(metrics.visibleNode, 0)],
    ['Visible Edge', formatNumber(metrics.visibleEdge, 0)],
    ['FPS (est)', formatNumber(metrics.fps, 0)],
  ];

  return (
    <footer className="flex h-8 flex-shrink-0 items-center gap-4 overflow-x-auto border-t border-slate-800 bg-slate-900 px-4 text-[11px] text-slate-400">
      {items.map(([label, value]) => (
        <div key={label} className="flex items-center gap-1 whitespace-nowrap">
          <span className="text-slate-500">{label}:</span>
          <span className="font-mono text-slate-300">{value}</span>
        </div>
      ))}
    </footer>
  );
}
