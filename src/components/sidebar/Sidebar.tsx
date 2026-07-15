import type { ChangeEvent } from 'react';
import type { MapLayerVisibility } from '../../hooks/useMapLayers';
import { RADIUS_OPTIONS } from '../../hooks/useRadiusFilter';

interface SidebarProps {
  visibility: MapLayerVisibility;
  onToggle: (key: keyof MapLayerVisibility) => void;
  opacity: number;
  onOpacityChange: (v: number) => void;
  nodeSize: number;
  onNodeSizeChange: (v: number) => void;
  edgeWidth: number;
  onEdgeWidthChange: (v: number) => void;
  radiusMeters: number;
  onRadiusChange: (v: number) => void;
  onLoadNodeFile: (file: File) => void;
  onLoadEdgeFile: (file: File) => void;
  nodeFileName: string | null;
  edgeFileName: string | null;
  onLoadBoth: () => void;
  canLoad: boolean;
  isLoading: boolean;
}

const LAYER_LABELS: [keyof MapLayerVisibility, string][] = [
  ['showRoadEdge', 'Show Road Edge'],
  ['showRoadNode', 'Show Road Node'],
  ['showGeometry', 'Show Geometry'],
  ['showLabels', 'Show Labels'],
  ['showNodeId', 'Show Node ID'],
  ['showEdgeId', 'Show Edge ID'],
  ['showDeadEnd', 'Show Dead End'],
  ['showOneWay', 'Show One Way'],
  ['showConnectedComponents', 'Show Connected Components'],
  ['showDegreeHeatmap', 'Show Degree Heatmap'],
  ['showBoundingBox', 'Show Bounding Box'],
  ['showRadius', 'Show Radius'],
  ['showShortestPath', 'Show Shortest Path'],
];

function FileButton({
  label,
  fileName,
  onSelect,
}: {
  label: string;
  fileName: string | null;
  onSelect: (file: File) => void;
}) {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onSelect(file);
  };

  return (
    <label className="block cursor-pointer rounded border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-200 hover:bg-slate-700">
      <div className="font-medium">{label}</div>
      <div className="truncate text-slate-400">{fileName ?? 'Belum dipilih'}</div>
      <input type="file" accept=".geojson,.json" className="hidden" onChange={handleChange} />
    </label>
  );
}

export function Sidebar(props: SidebarProps) {
  const {
    visibility,
    onToggle,
    opacity,
    onOpacityChange,
    nodeSize,
    onNodeSizeChange,
    edgeWidth,
    onEdgeWidthChange,
    radiusMeters,
    onRadiusChange,
    onLoadNodeFile,
    onLoadEdgeFile,
    nodeFileName,
    edgeFileName,
    onLoadBoth,
    canLoad,
    isLoading,
  } = props;

  return (
    <aside className="flex h-full w-72 flex-shrink-0 flex-col overflow-y-auto border-r border-slate-800 bg-slate-900 text-slate-200">
      <div className="border-b border-slate-800 p-4">
        <h1 className="text-sm font-bold tracking-wide text-slate-100">
          Cimitage Graph Inspector
        </h1>
        <p className="mt-1 text-[11px] text-slate-500">Developer GIS Tools</p>
      </div>

      <div className="space-y-2 border-b border-slate-800 p-4">
        <FileButton label="Load road_nodes.geojson" fileName={nodeFileName} onSelect={onLoadNodeFile} />
        <FileButton
          label="Load road_edges_cleaned.geojson"
          fileName={edgeFileName}
          onSelect={onLoadEdgeFile}
        />
        <button
          type="button"
          disabled={!canLoad || isLoading}
          onClick={onLoadBoth}
          className="w-full rounded bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
        >
          {isLoading ? 'Memuat...' : 'Load GeoJSON'}
        </button>
      </div>

      <div className="border-b border-slate-800 p-4">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Graph
        </h2>
        <div className="space-y-1.5">
          {LAYER_LABELS.map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={visibility[key]}
                onChange={() => onToggle(key)}
                className="h-3.5 w-3.5 accent-emerald-500"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div className="border-b border-slate-800 p-4">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Radius (m)
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {RADIUS_OPTIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onRadiusChange(r)}
              className={`rounded px-2 py-1 text-[11px] ${
                radiusMeters === r
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4 border-b border-slate-800 p-4">
        <SliderRow label="Opacity" value={opacity} min={0} max={1} step={0.05} onChange={onOpacityChange} />
        <SliderRow label="Node Size" value={nodeSize} min={1} max={10} step={1} onChange={onNodeSizeChange} />
        <SliderRow label="Edge Width" value={edgeWidth} min={1} max={10} step={1} onChange={onEdgeWidthChange} />
      </div>
    </aside>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
        <span>{label}</span>
        <span className="text-slate-300">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-emerald-500"
      />
    </div>
  );
}
