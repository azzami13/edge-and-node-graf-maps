import { useState } from 'react';
import type { LatLng } from '../../types/graph';

interface RadiusPanelProps {
  enabled: boolean;
  onEnabledChange: (v: boolean) => void;
  markerPosition: LatLng | null;
  onMarkerPositionChange: (v: LatLng) => void;
}

export function RadiusPanel({
  enabled,
  onEnabledChange,
  markerPosition,
  onMarkerPositionChange,
}: RadiusPanelProps) {
  const [lat, setLat] = useState(markerPosition?.[0]?.toString() ?? '');
  const [lng, setLng] = useState(markerPosition?.[1]?.toString() ?? '');

  const apply = () => {
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (Number.isFinite(latNum) && Number.isFinite(lngNum)) {
      onMarkerPositionChange([latNum, lngNum]);
    }
  };

  return (
    <div className="border-b border-slate-800 p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Radius Mode (Sakoci)
        </h3>
        <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onEnabledChange(e.target.checked)}
            className="h-3.5 w-3.5 accent-sky-500"
          />
          Aktif
        </label>
      </div>
      <div className="flex gap-1.5">
        <input
          value={lat}
          onChange={(e) => setLat(e.target.value)}
          placeholder="Latitude"
          className="w-full rounded border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-slate-200"
        />
        <input
          value={lng}
          onChange={(e) => setLng(e.target.value)}
          placeholder="Longitude"
          className="w-full rounded border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-slate-200"
        />
      </div>
      <button
        type="button"
        onClick={apply}
        className="mt-1.5 w-full rounded bg-slate-800 px-2 py-1.5 text-[11px] text-slate-200 hover:bg-slate-700"
      >
        Set Marker
      </button>
      <p className="mt-1 text-[10px] text-slate-500">
        Marker juga bisa di-drag langsung di peta (klik kanan+drag pada mode radius aktif).
      </p>
    </div>
  );
}
