import type { Graph } from '../../types/graph';
import type { Selection } from '../../hooks/useSelection';
import { formatMeters, formatNumber } from '../../utils/format';

export function DetailPanel({ graph, selection }: { graph: Graph; selection: Selection }) {
  if (!selection) {
    return (
      <div className="text-xs text-slate-500">
        Klik node atau edge pada peta untuk melihat detail.
      </div>
    );
  }

  if (selection.type === 'node') {
    const node = graph.nodes.get(selection.id);
    if (!node) return <div className="text-xs text-red-400">Node tidak ditemukan.</div>;

    const connectedEdges = [...graph.edges.values()].filter(
      (e) => e.fromNodeId === node.id || e.toNodeId === node.id,
    );
    const connectedNodeIds = new Set<number>();
    for (const e of connectedEdges) {
      if (e.fromNodeId !== null && e.fromNodeId !== node.id) connectedNodeIds.add(e.fromNodeId);
      if (e.toNodeId !== null && e.toNodeId !== node.id) connectedNodeIds.add(e.toNodeId);
    }

    return (
      <div className="space-y-2 text-xs">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Node Inspector
        </h3>
        <Row label="Node ID" value={String(node.id)} />
        <Row label="Coordinate" value={`${node.latLng[0].toFixed(6)}, ${node.latLng[1].toFixed(6)}`} />
        <Row label="Degree" value={String(node.degree)} />
        <Row label="Connected Edge" value={connectedEdges.map((e) => e.id).join(', ') || '—'} />
        <Row label="Connected Node" value={[...connectedNodeIds].join(', ') || '—'} />
        <PropertiesBlock props={node.rawProperties} />
      </div>
    );
  }

  const edge = graph.edges.get(selection.id);
  if (!edge) return <div className="text-xs text-red-400">Edge tidak ditemukan.</div>;

  const geometryLength = edge.geometryLatLng.length;

  return (
    <div className="space-y-2 text-xs">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        Edge Inspector
      </h3>
      <Row label="Edge Code" value={String(edge.id)} />
      <Row label="Distance" value={formatMeters(edge.lengthM)} />
      <Row label="Length" value={formatMeters(edge.lengthM)} />
      <Row label="Cost" value={formatNumber(edge.cost, 3)} />
      <Row label="Reverse Cost" value={formatNumber(edge.reverseCost, 3)} />
      <Row label="One Way" value={edge.oneWay ? 'Ya' : 'Tidak'} />
      <Row label="Vehicle Accessible" value={edge.vehicleAccessible ? 'Ya' : 'Tidak'} />
      <Row label="Sakoci Allowed" value={edge.sakociAllowed ? 'Ya' : 'Tidak'} />
      <Row label="Geometry Length" value={`${geometryLength} vertex`} />
      <PropertiesBlock props={edge.rawProperties} />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-2 border-b border-slate-800/60 py-1">
      <span className="text-slate-400">{label}</span>
      <span className="text-right font-mono text-slate-200">{value}</span>
    </div>
  );
}

function PropertiesBlock({ props }: { props: Record<string, unknown> }) {
  const entries = Object.entries(props).filter(([, v]) => v !== null && v !== undefined);
  return (
    <details className="mt-2 rounded border border-slate-800 bg-slate-900/60 p-2">
      <summary className="cursor-pointer text-slate-400">Properties ({entries.length})</summary>
      <div className="mt-2 max-h-48 space-y-1 overflow-y-auto">
        {entries.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2 text-[11px]">
            <span className="text-slate-500">{k}</span>
            <span className="text-right text-slate-300">{String(v)}</span>
          </div>
        ))}
      </div>
    </details>
  );
}
