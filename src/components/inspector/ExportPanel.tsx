interface ExportPanelProps {
  onExportGeoJson: () => void;
  onExportCsv: () => void;
}

export function ExportPanel({ onExportGeoJson, onExportCsv }: ExportPanelProps) {
  return (
    <div className="p-3">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        Export
      </h3>
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={onExportGeoJson}
          className="flex-1 rounded bg-slate-800 px-2 py-1.5 text-[11px] text-slate-200 hover:bg-slate-700"
        >
          Export Visible Graph (GeoJSON)
        </button>
      </div>
      <div className="mt-1.5 flex gap-1.5">
        <button
          type="button"
          onClick={onExportCsv}
          className="flex-1 rounded bg-slate-800 px-2 py-1.5 text-[11px] text-slate-200 hover:bg-slate-700"
        >
          Export Statistics (CSV)
        </button>
      </div>
    </div>
  );
}
