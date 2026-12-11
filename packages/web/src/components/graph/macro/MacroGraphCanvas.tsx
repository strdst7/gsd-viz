import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Graph, NodeEvent } from '@antv/g6';
import { useProjectStore, useActiveSnapshot, useActiveDiff } from '../../../store/project-store.ts';
import {
  transformSnapshotToG6,
  sanitizeDocumentPath,
  type MacroGraphData,
} from './g6-adapter.ts';
import { MacroToolbar } from './MacroToolbar.tsx';
import { Loader2 } from 'lucide-react';
import { G6ViewportDriver } from '../viewport/g6-driver.ts';
import { ThemedMinimapHousing } from '../viewport/ThemedMinimapHousing.tsx';
import { computeGraphBounds } from '../viewport/viewport-matrix.ts';
import type { RadarNodeItem, RadarEdgeItem } from '../viewport/radar-rasterizer.ts';

export interface MacroGraphCanvasProps {
  className?: string;
}

export const MacroGraphCanvas: React.FC<MacroGraphCanvasProps> = ({
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<Graph | null>(null);

  const activeSnapshot = useActiveSnapshot();
  const activeDiff = useActiveDiff();
  const simulatedPlanStatuses = useProjectStore((s) => s.simulatedPlanStatuses);
  const openDocument = useProjectStore((s) => s.openDocument);
  const showMinimap = useProjectStore((s) => s.showMinimap);
  const toggleMinimap = useProjectStore((s) => s.toggleMinimap);

  const [isLoading, setIsLoading] = useState(true);
  const [layoutType, setLayoutType] = useState<'dagre' | 'concentric' | 'force'>('dagre');
  const [nodeCount, setNodeCount] = useState(0);
  const [edgeCount, setEdgeCount] = useState(0);

  // Global hotkey 'M' toggle listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'm' || e.key === 'M') {
        const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || (e.target as HTMLElement)?.isContentEditable) {
          return;
        }
        toggleMinimap();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleMinimap]);

  // Transform snapshot to G6 data model with active diff styling & ghost node layout stability
  const graphData: MacroGraphData = useMemo(() => {
    return transformSnapshotToG6(activeSnapshot, simulatedPlanStatuses, activeDiff);
  }, [activeSnapshot, simulatedPlanStatuses, activeDiff]);

  useEffect(() => {
    setNodeCount(graphData.nodes.length);
    setEdgeCount(graphData.edges.length);
  }, [graphData]);

  // Compute graph bounds for viewport driver
  const graphBounds = useMemo(() => {
    return computeGraphBounds(
      graphData.nodes.map((n: any) => ({
        position: {
          x: typeof n.style?.x === 'number' ? n.style.x : 0,
          y: typeof n.style?.y === 'number' ? n.style.y : 0,
        },
        width: typeof n.style?.size === 'number' ? n.style.size : 80,
        height: typeof n.style?.size === 'number' ? n.style.size : 80,
      }))
    );
  }, [graphData]);

  // Initialize Viewport Driver
  const viewportDriver = useMemo(() => {
    return new G6ViewportDriver({
      getGraph: () => graphRef.current,
      getBounds: () => graphBounds,
      getContainer: () => containerRef.current,
    });
  }, [graphBounds]);

  // Transform nodes & edges to Radar items
  const radarNodes: RadarNodeItem[] = useMemo(() => {
    return graphData.nodes.map((n: any) => ({
      id: n.id,
      position: {
        x: typeof n.style?.x === 'number' ? n.style.x : 0,
        y: typeof n.style?.y === 'number' ? n.style.y : 0,
      },
      status: n.data?.status || 'pending',
      width: typeof n.style?.size === 'number' ? n.style.size : 80,
      height: typeof n.style?.size === 'number' ? n.style.size : 80,
    }));
  }, [graphData]);

  const radarEdges: RadarEdgeItem[] = useMemo(() => {
    const nodePosMap = new Map<string, { x: number; y: number }>();
    for (const node of graphData.nodes as any[]) {
      nodePosMap.set(node.id, {
        x: typeof node.style?.x === 'number' ? node.style.x : 0,
        y: typeof node.style?.y === 'number' ? node.style.y : 0,
      });
    }

    const edges: RadarEdgeItem[] = [];
    for (const e of graphData.edges as any[]) {
      const sourcePos = nodePosMap.get(e.source);
      const targetPos = nodePosMap.get(e.target);
      if (sourcePos && targetPos) {
        edges.push({ sourcePos, targetPos });
      }
    }
    return edges;
  }, [graphData]);

  // Layout configuration generator
  const getLayoutConfig = useCallback((type: 'dagre' | 'concentric' | 'force') => {
    if (type === 'dagre') {
      return {
        type: 'dagre',
        rankdir: 'LR',
        nodesep: 40,
        ranksep: 80,
        align: 'DL',
      };
    } else if (type === 'concentric') {
      return {
        type: 'concentric',
        nodeSize: 120,
        equidistant: true,
      };
    } else {
      return {
        type: 'force',
        linkDistance: 160,
        nodeStrength: -350,
      };
    }
  }, []);

  // Initialize and manage G6 Graph lifecycle
  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth || 800;
    const height = containerRef.current.clientHeight || 600;

    const graph = new Graph({
      container: containerRef.current,
      width,
      height,
      autoFit: 'view',
      autoResize: true,
      data: {
        nodes: graphData.nodes as any,
        edges: graphData.edges as any,
        combos: graphData.combos as any,
      },
      layout: getLayoutConfig(layoutType),
      behaviors: [
        'drag-canvas',
        'zoom-canvas',
        'drag-element',
      ],
      animation: true,
    });

    graphRef.current = graph;
    viewportDriver.bindGraphEvents(graph);

    // Node click handler -> opens markdown drawer
    const handleNodeClick = (e: any) => {
      const targetNodeId = e?.target?.id;
      if (!targetNodeId) return;

      const nodeData = graphData.nodes.find((n) => n.id === targetNodeId);
      if (nodeData?.data?.documentPath) {
        const sanitized = sanitizeDocumentPath(nodeData.data.documentPath);
        if (sanitized) {
          openDocument(sanitized);
        }
      }
    };

    graph.on(NodeEvent.CLICK, handleNodeClick);

    // Initial render
    graph
      .render()
      .then(() => {
        setIsLoading(false);
        graph.fitView();
        viewportDriver.notifyViewportChange(viewportDriver.getViewport());
      })
      .catch((err) => {
        console.warn('G6 render error:', err);
        setIsLoading(false);
      });

    // Resize observer to keep canvas responsive smoothly
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newW, height: newH } = entry.contentRect;
        if (newW > 0 && newH > 0 && graphRef.current) {
          graphRef.current.setSize(newW, newH);
        }
      }
    });

    resizeObserver.observe(containerRef.current);

    // Cleanup on unmount (Mitigation for T-04-05)
    return () => {
      resizeObserver.disconnect();
      graph.off(NodeEvent.CLICK, handleNodeClick);
      viewportDriver.destroy();
      graph.destroy();
      graphRef.current = null;
    };
  }, [getLayoutConfig, layoutType, viewportDriver]);

  // Update data when snapshot or statuses change without resetting user pan/zoom viewport
  const isFirstDataRender = useRef(true);

  useEffect(() => {
    if (!graphRef.current) return;
    graphRef.current.setData({
      nodes: graphData.nodes as any,
      edges: graphData.edges as any,
      combos: graphData.combos as any,
    });
    graphRef.current
      .render()
      .then(() => {
        if (isFirstDataRender.current) {
          isFirstDataRender.current = false;
          graphRef.current?.fitView();
        }
        viewportDriver.notifyViewportChange(viewportDriver.getViewport());
      })
      .catch(() => {});
  }, [graphData, viewportDriver]);

  // Toolbar actions
  const handleZoomIn = () => {
    graphRef.current?.zoomBy(1.2);
  };

  const handleZoomOut = () => {
    graphRef.current?.zoomBy(0.8);
  };

  const handleFitView = () => {
    graphRef.current?.fitView();
  };

  const handleLayoutChange = (newLayout: 'dagre' | 'concentric' | 'force') => {
    setLayoutType(newLayout);
    if (graphRef.current) {
      graphRef.current.setLayout(getLayoutConfig(newLayout));
      graphRef.current.render().then(() => {
        graphRef.current?.fitView();
        viewportDriver.notifyViewportChange(viewportDriver.getViewport());
      });
    }
  };

  return (
    <div
      className={`relative w-full h-full min-h-[550px] bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden select-none ${className}`}
    >
      {/* Controls toolbar */}
      <MacroToolbar
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onFitView={handleFitView}
        showMinimap={showMinimap}
        onToggleMinimap={toggleMinimap}
        layoutType={layoutType}
        onLayoutChange={handleLayoutChange}
        nodeCount={nodeCount}
        edgeCount={edgeCount}
      />

      {/* Loading state indicator */}
      {isLoading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[var(--bg-canvas)]/80 backdrop-blur-sm text-[var(--accent-primary)] gap-3">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="text-xs font-mono tracking-wider">
            INITIALIZING G6 MACRO TOPOLOGY ENGINE...
          </span>
        </div>
      )}

      {/* G6 Canvas Container */}
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        style={{ width: '100%', height: '100%', minHeight: '550px' }}
      />

      {/* Unified Themed Minimap Housing */}
      {showMinimap && (
        <ThemedMinimapHousing
          driver={viewportDriver}
          nodes={radarNodes}
          edges={radarEdges}
          className="bottom-4 right-4"
        />
      )}
    </div>
  );
};
