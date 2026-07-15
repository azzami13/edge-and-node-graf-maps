import { useEffect, useMemo, useState } from 'react';
import { Sidebar } from './components/sidebar/Sidebar';
import { MapView } from './components/map/MapView';
import { StatisticsPanel } from './components/inspector/StatisticsPanel';
import { DetailPanel } from './components/inspector/DetailPanel';
import { SearchBox } from './components/inspector/SearchBox';
import { PathInspectorPanel } from './components/inspector/PathInspectorPanel';
import { RadiusPanel } from './components/inspector/RadiusPanel';
import { ValidationPanel } from './components/inspector/ValidationPanel';
import { ExportPanel } from './components/inspector/ExportPanel';
import { StatusBar, type DebugMetrics } from './components/status/StatusBar';

import { useGeoJsonLoader } from './hooks/useGeoJsonLoader';
import { useGraph } from './hooks/useGraph';
import { useMapLayers } from './hooks/useMapLayers';
import { useSelection } from './hooks/useSelection';
import { useSearch } from './hooks/useSearch';
import { useRadiusFilter } from './hooks/useRadiusFilter';
import { useDijkstraRunner } from './hooks/useDijkstraRunner';

import { exportStatisticsAsCsv, exportVisibleGraphAsGeoJson, downloadTextFile } from './core/exportGraph';

interface PerformanceMemory {
  usedJSHeapSize: number;
}

export default function App() {
  const loader = useGeoJsonLoader();
  const graphBundle = useGraph(loader.data);

  const [nodeFile, setNodeFile] = useState<File | null>(null);
  const [edgeFile, setEdgeFile] = useState<File | null>(null);

  const layers = useMapLayers();
  const { selection, selectNode, selectEdge, clearSelection } = useSelection();
  const search = useSearch(graphBundle?.graph ?? null);
  const radius = useRadiusFilter(graphBundle?.graph ?? null);
  const dijkstra = useDijkstraRunner(graphBundle?.graph ?? null);

  const [pickMode, setPickMode] = useState<'start' | 'end' | null>(null);
  const [startNodeId, setStartNodeId] = useState<number | null>(null);
  const [endNodeId, setEndNodeId] = useState<number | null>(null);

  const [renderTimeMs, setRenderTimeMs] = useState(0);

  const handleSelectNode = (id: number) => {
    if (pickMode === 'start') {
      setStartNodeId(id);
      setPickMode(null);
      return;
    }
    if (pickMode === 'end') {
      setEndNodeId(id);
      setPickMode(null);
      return;
    }
    selectNode(id);
  };

  const handleSelectEdge = (id: number) => {
    selectEdge(id);
  };

  useEffect(() => {
    if (search.result) {
      if (search.result.type === 'node' && search.result.id !== undefined) selectNode(search.result.id);
      if (search.result.type === 'edge' && search.result.id !== undefined) selectEdge(search.result.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.result]);

  const visibleNodeIds = useMemo(() => {
    if (!graphBundle) return null;
    return radius.enabled ? radius.filteredNodeIds : null;
  }, [graphBundle, radius.enabled, radius.filteredNodeIds]);

  const visibleEdgeIds = useMemo(() => {
    if (!graphBundle) return null;
    if (!radius.enabled || !radius.filteredNodeIds) return null;
    const filtered = radius.filterEdges([...graphBundle.graph.edges.values()]);
    return new Set(filtered.map((e) => e.id));
  }, [graphBundle, radius]);

  useEffect(() => {
    const t0 = performance.now();
    const raf = requestAnimationFrame(() => setRenderTimeMs(performance.now() - t0));
    return () => cancelAnimationFrame(raf);
  }, [graphBundle, visibleNodeIds, visibleEdgeIds, layers.visibility]);

  const handleLoadBoth = () => {
    if (nodeFile && edgeFile) loader.loadFiles(nodeFile, edgeFile);
  };

  const handleExportGeoJson = () => {
    if (!graphBundle) return;
    const nodes = [...graphBundle.graph.nodes.values()].filter(
      (n) => !visibleNodeIds || visibleNodeIds.has(n.id),
    );
    const edges = [...graphBundle.graph.edges.values()].filter(
      (e) => !visibleEdgeIds || visibleEdgeIds.has(e.id),
    );
    downloadTextFile(
      exportVisibleGraphAsGeoJson(nodes, edges),
      'cimitage_visible_graph.geojson',
      'application/geo+json',
    );
  };

  const handleExportCsv = () => {
    if (!graphBundle) return;
    downloadTextFile(exportStatisticsAsCsv(graphBundle.statistics), 'cimitage_statistics.csv', 'text/csv');
  };

  const memoryUsageMb = useMemo(() => {
    const perf = performance as Performance & { memory?: PerformanceMemory };
    return perf.memory ? perf.memory.usedJSHeapSize / (1024 * 1024) : null;
  }, [renderTimeMs]);

  const debugMetrics: DebugMetrics = {
    renderTimeMs,
    parsingTimeMs: loader.data?.parsingTimeMs ?? 0,
    memoryUsageMb,
    zoomLevel: 14,
    visibleNode: visibleNodeIds ? visibleNodeIds.size : graphBundle?.statistics.totalNode ?? 0,
    visibleEdge: visibleEdgeIds ? visibleEdgeIds.size : graphBundle?.statistics.totalEdge ?? 0,
    fps: 60,
  };

  return (
    <div className="flex h-screen w-screen flex-col bg-slate-950 text-slate-200">
      <div className="flex min-h-0 flex-1">
        <Sidebar
          visibility={layers.visibility}
          onToggle={layers.toggle}
          opacity={layers.opacity}
          onOpacityChange={layers.setOpacity}
          nodeSize={layers.nodeSize}
          onNodeSizeChange={layers.setNodeSize}
          edgeWidth={layers.edgeWidth}
          onEdgeWidthChange={layers.setEdgeWidth}
          radiusMeters={radius.radiusMeters}
          onRadiusChange={radius.setRadiusMeters}
          onLoadNodeFile={setNodeFile}
          onLoadEdgeFile={setEdgeFile}
          nodeFileName={nodeFile?.name ?? null}
          edgeFileName={edgeFile?.name ?? null}
          onLoadBoth={handleLoadBoth}
          canLoad={!!nodeFile && !!edgeFile}
          isLoading={loader.status === 'loading'}
        />

        <main className="relative min-w-0 flex-1">
          {graphBundle ? (
            <MapView
              graph={graphBundle.graph}
              visibleNodeIds={visibleNodeIds}
              visibleEdgeIds={visibleEdgeIds}
              visibility={layers.visibility}
              opacity={layers.opacity}
              nodeSize={layers.nodeSize}
              edgeWidth={layers.edgeWidth}
              selection={selection}
              onSelectNode={handleSelectNode}
              onSelectEdge={handleSelectEdge}
              radiusCenter={radius.markerPosition}
              radiusMeters={radius.radiusMeters}
              pathResult={dijkstra.result}
              visibleSteps={dijkstra.visibleSteps}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              {loader.status === 'error'
                ? `Gagal memuat: ${loader.error}`
                : 'Muat road_nodes.geojson dan road_edges_cleaned.geojson dari sidebar kiri untuk memulai.'}
            </div>
          )}
        </main>

        <aside className="flex h-full w-80 flex-shrink-0 flex-col overflow-y-auto border-l border-slate-800 bg-slate-900">
          {graphBundle ? (
            <>
              <SearchBox
                query={search.query}
                onQueryChange={search.setQuery}
                onSearch={search.search}
                notFound={search.notFound}
              />
              <RadiusPanel
                enabled={radius.enabled}
                onEnabledChange={radius.setEnabled}
                markerPosition={radius.markerPosition}
                onMarkerPositionChange={radius.setMarkerPosition}
              />
              <PathInspectorPanel
                pickMode={pickMode}
                onPickModeChange={setPickMode}
                startNodeId={startNodeId}
                endNodeId={endNodeId}
                onRun={() => {
                  if (startNodeId !== null && endNodeId !== null) dijkstra.run(startNodeId, endNodeId);
                }}
                result={dijkstra.result}
                playbackStatus={dijkstra.playbackStatus}
                onPlay={dijkstra.play}
                onPause={dijkstra.pause}
                onReset={dijkstra.reset}
                stepIndex={dijkstra.stepIndex}
                totalSteps={dijkstra.result?.steps.length ?? 0}
              />
              <div className="border-b border-slate-800 p-3">
                <DetailPanel graph={graphBundle.graph} selection={selection} />
                {selection && (
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="mt-2 text-[11px] text-slate-500 hover:text-slate-300"
                  >
                    Clear selection
                  </button>
                )}
              </div>
              <div className="border-b border-slate-800 p-3">
                <StatisticsPanel stats={graphBundle.statistics} />
              </div>
              <ValidationPanel report={graphBundle.report} />
              <ExportPanel onExportGeoJson={handleExportGeoJson} onExportCsv={handleExportCsv} />
            </>
          ) : (
            <div className="p-4 text-xs text-slate-500">
              Inspector akan aktif setelah graph dimuat.
            </div>
          )}
        </aside>
      </div>

      <StatusBar metrics={debugMetrics} />
    </div>
  );
}
