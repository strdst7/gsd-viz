import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Graph, NodeEvent } from '@antv/g6';
import { useProjectStore } from '../../../store/project-store.ts';
import {
  transformSnapshotToG6,
  sanitizeDocumentPath,
  type MacroGraphData,
} from './g6-adapter.ts';
import { MacroToolbar } from './MacroToolbar.tsx';
import { Loader2 } from 'lucide-react';

export interface MacroGraphCanvasProps {
  className?: string;
}

export const MacroGraphCanvas: React.FC<MacroGraphCanvasProps> = ({
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<Graph | null>(null);

  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const simulatedPlanStatuses = useProjectStore((s) => s.simulatedPlanStatuses);
  const openDocument = useProjectStore((s) => s.openDocument);

  const [isLoading, setIsLoading] = useState(true);
  const [layoutType, setLayoutType] = useState<'dagre' | 'concentric' | 'force'>('dagre');
  const [showMinimap, setShowMinimap] = useState(true);
  const [nodeCount, setNodeCount] = useState(0);
  const [edgeCount, setEdgeCount] = useState(0);

  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout';

  // Transform snapshot to G6 data model
  const graphData: MacroGraphData = React.useMemo(() => {
    return transformSnapshotToG6(projectSnapshot, simulatedPlanStatuses);
  }, [projectSnapshot, simulatedPlanStatuses]);

  useEffect(() => {
    setNodeCount(graphData.nodes.length);
    setEdgeCount(graphData.edges.length);
  }, [graphData]);

  // Layout configuration generator
  const getLayoutConfig = useCallback((type: 'dagre' | 'concentric' | 'force') => {
    if (type === 'dagre') {
      return {
        type: 'dagre',
        rankdir: 'LR',
        nodesep: 25,
        ranksep: 50,
      };
    } else if (type === 'concentric') {
      return {
        type: 'concentric',
        nodeSize: 80,
      };
    } else {
      return {
        type: 'force',
        linkDistance: 120,
        nodeStrength: -200,
      };
    }
  }, []);

  // Initialize and manage G6 Graph lifecycle
  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth || 800;
    const height = containerRef.current.clientHeight || 600;

    const plugins = showMinimap
      ? [
          {
            key: 'macro-minimap',
            type: 'minimap',
            size: [180, 120],
            position: 'right-bottom',
            containerStyle: isWipeout
              ? {
                  background: '#ffffff',
                  border: '2px solid #000000',
                  borderRadius: '0px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                }
              : {
                  background: '#090d16',
                  border: '1px solid #1e293b',
                  borderRadius: '8px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                },
          },
        ]
      : [];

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
      plugins,
      animation: true,
    });

    graphRef.current = graph;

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
      graph.destroy();
      graphRef.current = null;
    };
  }, [getLayoutConfig, showMinimap]);

  // Update data when snapshot or statuses change
  useEffect(() => {
    if (!graphRef.current) return;
    graphRef.current.setData({
      nodes: graphData.nodes as any,
      edges: graphData.edges as any,
      combos: graphData.combos as any,
    });
    graphRef.current.render().catch(() => {});
  }, [graphData]);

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
      graphRef.current.render().then(() => graphRef.current?.fitView());
    }
  };

  const handleToggleMinimap = () => {
    setShowMinimap((prev) => !prev);
  };

  return (
    <div
      className={`relative w-full h-full min-h-[550px] ${
        isWipeout ? 'bg-[#f7f9fb]' : 'bg-slate-950'
      } overflow-hidden select-none ${className}`}
    >
      {/* Controls toolbar */}
      <MacroToolbar
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onFitView={handleFitView}
        showMinimap={showMinimap}
        onToggleMinimap={handleToggleMinimap}
        layoutType={layoutType}
        onLayoutChange={handleLayoutChange}
        nodeCount={nodeCount}
        edgeCount={edgeCount}
      />

      {/* Loading state indicator */}
      {isLoading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm text-cyan-400 gap-3">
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
    </div>
  );
};
