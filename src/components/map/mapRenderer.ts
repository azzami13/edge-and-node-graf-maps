import L from 'leaflet';
import type { EdgeRecord, Graph, LatLng, NodeRecord } from '../../types/graph';
import type { MapLayerVisibility } from '../../hooks/useMapLayers';

/**
 * Thin wrapper around Leaflet that owns all layer groups and knows how to
 * (re)draw them from graph data + visibility flags. Kept separate from React
 * so it can be reused in Cimitage main app with a different UI shell.
 */
export class MapRenderer {
  private map: L.Map;
  private layers: Record<string, L.LayerGroup> = {};
  private onNodeClick: (id: number) => void;
  private onEdgeClick: (id: number) => void;

  constructor(
    container: HTMLElement,
    onNodeClick: (id: number) => void,
    onEdgeClick: (id: number) => void,
  ) {
    this.onNodeClick = onNodeClick;
    this.onEdgeClick = onEdgeClick;

    this.map = L.map(container, {
      preferCanvas: true,
      zoomControl: true,
    }).setView([-6.9147, 107.6098], 14);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 20,
    }).addTo(this.map);

    const layerNames = [
      'edge',
      'node',
      'deadEnd',
      'oneWay',
      'boundingBox',
      'radius',
      'shortestPathEdge',
      'shortestPathNode',
      'animation',
    ];
    for (const name of layerNames) {
      this.layers[name] = L.layerGroup().addTo(this.map);
    }
  }

  getMap(): L.Map {
    return this.map;
  }

  fitToBounds(bounds: L.LatLngBoundsExpression): void {
    this.map.fitBounds(bounds, { padding: [20, 20] });
  }

  flyTo(latLng: LatLng, zoom = 17): void {
    this.map.flyTo(latLng, zoom);
  }

  clearAll(): void {
    Object.values(this.layers).forEach((layer) => layer.clearLayers());
  }

  private setLayerVisible(name: string, visible: boolean): void {
    const layer = this.layers[name];
    if (!layer) return;
    if (visible && !this.map.hasLayer(layer)) layer.addTo(this.map);
    if (!visible && this.map.hasLayer(layer)) this.map.removeLayer(layer);
  }

  render(
    graph: Graph,
    visibleNodeIds: Set<number> | null,
    visibleEdgeIds: Set<number> | null,
    visibility: MapLayerVisibility,
    opacity: number,
    nodeSize: number,
    edgeWidth: number,
    selectedId: { type: 'node' | 'edge'; id: number } | null,
  ): void {
    this.clearAll();

    this.setLayerVisible('edge', visibility.showRoadEdge);
    this.setLayerVisible('node', visibility.showRoadNode);
    this.setLayerVisible('deadEnd', visibility.showDeadEnd);
    this.setLayerVisible('oneWay', visibility.showOneWay);
    this.setLayerVisible('boundingBox', visibility.showBoundingBox);

    const edges = [...graph.edges.values()].filter(
      (e) => !visibleEdgeIds || visibleEdgeIds.has(e.id),
    );
    const nodes = [...graph.nodes.values()].filter(
      (n) => !visibleNodeIds || visibleNodeIds.has(n.id),
    );

    this.renderEdges(edges, visibility, opacity, edgeWidth, selectedId);
    this.renderNodes(nodes, visibility, opacity, nodeSize, selectedId);

    if (visibility.showDeadEnd) this.renderDeadEnds(nodes, nodeSize);
    if (visibility.showBoundingBox && graph.boundingBox) this.renderBoundingBox(graph.boundingBox);
  }

  private renderEdges(
    edges: EdgeRecord[],
    visibility: MapLayerVisibility,
    opacity: number,
    edgeWidth: number,
    selectedId: { type: 'node' | 'edge'; id: number } | null,
  ): void {
    let hasLogged = false; // Log only the first edge
    for (const edge of edges) {
      if (edge.geometryLatLng.length < 2) continue;

      if (!hasLogged) {
        console.log('--- DEBUG RENDER EDGE ---');
        console.log('Rendering edge ID:', edge.id);
        console.log('geometryLatLng.length:', edge.geometryLatLng.length);
        console.log('geometryLatLng[0]:', JSON.stringify(edge.geometryLatLng[0]));
        console.log(
          'geometryLatLng[last]:',
          JSON.stringify(edge.geometryLatLng[edge.geometryLatLng.length - 1]),
        );
        console.log('-------------------------');
        hasLogged = true;
      }

      const isSelected = selectedId?.type === 'edge' && selectedId.id === edge.id;
      const isOneWayHighlight = visibility.showOneWay && edge.oneWay;

      // STEP 4: Force style to be obvious
      const color = '#ff0000'; // red
      const polyline = L.polyline(edge.geometryLatLng, {
        color,
        weight: 8, // thick
        opacity: 1, // opaque
      });

      polyline.on('click', () => this.onEdgeClick(edge.id));

      if (visibility.showEdgeId || visibility.showLabels) {
        const mid = edge.geometryLatLng[Math.floor(edge.geometryLatLng.length / 2)];
        polyline.bindTooltip(
          visibility.showLabels && edge.name ? edge.name : `#${edge.id}`,
          { permanent: false, sticky: true },
        );
        void mid;
      }

      polyline.addTo(this.layers.edge);
    }

    if (!(window as any).__hasLoggedEdgeRender) {
      console.log('--- DEBUG POST-RENDER ---');
      let polylineCount = 0;
      this.layers.edge.eachLayer((layer) => {
        if (layer instanceof L.Polyline) {
          polylineCount++;
        }
      });
      console.log('Polylines in edge layer:', polylineCount);
      console.log('Is edge layer on map?', this.map.hasLayer(this.layers.edge));
      console.log('-------------------------');
      (window as any).__hasLoggedEdgeRender = true;
    }
  }

  private renderNodes(
    nodes: NodeRecord[],
    visibility: MapLayerVisibility,
    opacity: number,
    nodeSize: number,
    selectedId: { type: 'node' | 'edge'; id: number } | null,
  ): void {
    for (const node of nodes) {
      const isSelected = selectedId?.type === 'node' && selectedId.id === node.id;
      const circle = L.circleMarker(node.latLng, {
        radius: isSelected ? nodeSize + 3 : nodeSize,
        color: isSelected ? '#facc15' : '#6b7280',
        fillColor: isSelected ? '#facc15' : '#9ca3af',
        fillOpacity: opacity + 0.3,
        weight: 1,
      });

      circle.on('click', () => this.onNodeClick(node.id));

      if (visibility.showNodeId) {
        circle.bindTooltip(`#${node.id}`, { permanent: false });
      }

      circle.addTo(this.layers.node);
    }
  }

  private renderDeadEnds(nodes: NodeRecord[], nodeSize: number): void {
    for (const node of nodes) {
      if (node.degree !== 1) continue;
      L.circleMarker(node.latLng, {
        radius: nodeSize + 1,
        color: '#dc2626',
        fillColor: '#ef4444',
        fillOpacity: 0.9,
        weight: 1,
      }).addTo(this.layers.deadEnd);
    }
  }

  private renderBoundingBox(bbox: {
    minLat: number;
    minLng: number;
    maxLat: number;
    maxLng: number;
  }): void {
    L.rectangle(
      [
        [bbox.minLat, bbox.minLng],
        [bbox.maxLat, bbox.maxLng],
      ],
      { color: '#a855f7', weight: 1, fillOpacity: 0.03 },
    ).addTo(this.layers.boundingBox);
  }

  renderRadius(center: LatLng | null, radiusMeters: number, visible: boolean): void {
    this.layers.radius.clearLayers();
    this.setLayerVisible('radius', visible);
    if (!center || !visible) return;
    L.circle(center, { radius: radiusMeters, color: '#0ea5e9', fillOpacity: 0.05 }).addTo(
      this.layers.radius,
    );
    L.marker(center, { draggable: false }).addTo(this.layers.radius);
  }

  renderShortestPath(
    graph: Graph,
    nodePath: number[],
    edgePath: number[],
    visible: boolean,
  ): void {
    this.layers.shortestPathEdge.clearLayers();
    this.layers.shortestPathNode.clearLayers();
    this.setLayerVisible('shortestPathEdge', visible);
    this.setLayerVisible('shortestPathNode', visible);
    if (!visible) return;

    for (const edgeId of edgePath) {
      const edge = graph.edges.get(edgeId);
      if (!edge || edge.geometryLatLng.length < 2) continue;
      L.polyline(edge.geometryLatLng, { color: '#22c55e', weight: 6, opacity: 1 }).addTo(
        this.layers.shortestPathEdge,
      );
    }
    for (const nodeId of nodePath) {
      const node = graph.nodes.get(nodeId);
      if (!node) continue;
      L.circleMarker(node.latLng, {
        radius: 5,
        color: '#16a34a',
        fillColor: '#22c55e',
        fillOpacity: 1,
        weight: 1,
      }).addTo(this.layers.shortestPathNode);
    }
  }

  renderAnimationFrame(
    graph: Graph,
    visitedNodeIds: number[],
    relaxedEdgeIds: number[],
  ): void {
    this.layers.animation.clearLayers();
    for (const edgeId of relaxedEdgeIds) {
      const edge = graph.edges.get(edgeId);
      if (!edge || edge.geometryLatLng.length < 2) continue;
      L.polyline(edge.geometryLatLng, { color: '#f97316', weight: 3, opacity: 0.8 }).addTo(
        this.layers.animation,
      );
    }
    for (const nodeId of visitedNodeIds) {
      const node = graph.nodes.get(nodeId);
      if (!node) continue;
      L.circleMarker(node.latLng, {
        radius: 3,
        color: '#ea580c',
        fillColor: '#fb923c',
        fillOpacity: 1,
        weight: 1,
      }).addTo(this.layers.animation);
    }
  }

  destroy(): void {
    this.map.remove();
  }
}
