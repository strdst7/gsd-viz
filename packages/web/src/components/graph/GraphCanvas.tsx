import React, { useMemo, useState, useCallback, useRef, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  ReactFlowInstance,
  type NodeTypes,
} from '@xyflow/react';
import type { Phase, Plan } from '@gsd-viz/shared';
import { PlanCardNode } from './PlanCardNode.tsx';
import { buildGraphNodesAndEdges } from './graph-utils.ts';
import type { PlanNodeType, DependencyEdgeType } from './graph-types.ts';
import { GraphToolbar } from './GraphToolbar.tsx';
import {
  getLayoutedElements,
  type LayoutDirection,
} from './layout/dagre-layout.ts';
import { useProjectStore } from '../../store/project-store.ts';
import { getPlanDocumentPath } from '../../utils/plan-path.ts';
import { ReactFlowViewportDriver } from './viewport/react-flow-driver.ts';
import { ThemedMinimapHousing } from './viewport/ThemedMinimapHousing.tsx';
import { computeGraphBounds } from './viewport/viewport-matrix.ts';
import type { RadarNodeItem, RadarEdgeItem } from './viewport/radar-rasterizer.ts';

const nodeTypes: NodeTypes = {
  planNode: PlanCardNode,
};

export interface GraphCanvasProps {
  phase?: Phase | null;
  onNodeSelect?: (plan: Plan) => void;
  defaultDirection?: LayoutDirection;
}

export const GraphCanvas: React.FC<GraphCanvasProps> = ({
  phase,
  onNodeSelect,
  defaultDirection = 'TB',
}) => {
  const [direction, setDirection] = useState<LayoutDirection>(defaultDirection);
  const reactFlowInstance = useRef<ReactFlowInstance<PlanNodeType, DependencyEdgeType> | null>(null);
  const openDocument = useProjectStore((s) => s.openDocument);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const showMinimap = useProjectStore((s) => s.showMinimap);
  const toggleMinimap = useProjectStore((s) => s.toggleMinimap);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Compute base graph elements and apply initial Dagre layout
  const initialElements = useMemo(() => {
    const raw = buildGraphNodesAndEdges(phase, onNodeSelect);
    return getLayoutedElements<PlanNodeType, DependencyEdgeType>(raw.nodes, raw.edges, defaultDirection);
  }, [phase, onNodeSelect, defaultDirection]);

  const [nodes, setNodes, onNodesChange] = useNodesState<PlanNodeType>(initialElements.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<DependencyEdgeType>(initialElements.edges);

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

  // Compute graph bounds for viewport driver
  const graphBounds = useMemo(() => {
    return computeGraphBounds(
      nodes.map((n) => ({
        position: n.position,
        width: 180,
        height: 70,
      }))
    );
  }, [nodes]);

  // Initialize Viewport Driver
  const viewportDriver = useMemo(() => {
    return new ReactFlowViewportDriver({
      getInstance: () => reactFlowInstance.current as any,
      getBounds: () => graphBounds,
      getContainer: () => containerRef.current,
    });
  }, [graphBounds]);

  // Transform nodes & edges to Radar items
  const radarNodes: RadarNodeItem[] = useMemo(() => {
    return nodes.map((n) => ({
      id: n.id,
      position: n.position,
      status: n.data?.plan?.status || 'pending',
      width: 180,
      height: 70,
    }));
  }, [nodes]);

  const radarEdges: RadarEdgeItem[] = useMemo(() => {
    const nodePosMap = new Map(nodes.map((n) => [n.id, n.position]));
    const result: RadarEdgeItem[] = [];
    for (const e of edges) {
      const src = nodePosMap.get(e.source);
      const tgt = nodePosMap.get(e.target);
      if (src && tgt) {
        result.push({ sourcePos: src, targetPos: tgt });
      }
    }
    return result;
  }, [nodes, edges]);

  // Sync state if phase data changes externally (SSE updates), preserving user selection
  React.useEffect(() => {
    const raw = buildGraphNodesAndEdges(phase, onNodeSelect);
    const layouted = getLayoutedElements<PlanNodeType, DependencyEdgeType>(raw.nodes, raw.edges, direction);

    setNodes((prevNodes) => {
      const prevPosMap = new Map(prevNodes.map((n) => [n.id, n.position]));
      return layouted.nodes.map((node) => ({
        ...node,
        // Preserve manually dragged positions if present
        position: prevPosMap.get(node.id) || node.position,
        data: {
          ...node.data,
          isSelected: node.id === selectedNodeId,
        },
      }));
    });
    setEdges(layouted.edges);
  }, [phase, onNodeSelect, direction, selectedNodeId, setNodes, setEdges]);

  // Layout reorganization trigger
  const handleApplyLayout = useCallback(
    (newDirection: LayoutDirection) => {
      setDirection(newDirection);
      const raw = buildGraphNodesAndEdges(phase, onNodeSelect);
      const layouted = getLayoutedElements<PlanNodeType, DependencyEdgeType>(raw.nodes, raw.edges, newDirection);

      const nodesWithSelection = layouted.nodes.map((n) => ({
        ...n,
        data: {
          ...n.data,
          isSelected: n.id === selectedNodeId,
        },
      }));

      setNodes(nodesWithSelection);
      setEdges(layouted.edges);

      // Smoothly re-center and fit canvas after layout transition
      setTimeout(() => {
        reactFlowInstance.current?.fitView({ padding: 0.2, duration: 400 });
      }, 50);
    },
    [phase, onNodeSelect, selectedNodeId, setNodes, setEdges]
  );

  const handleFitView = useCallback(() => {
    reactFlowInstance.current?.fitView({ padding: 0.2, duration: 300 });
  }, []);

  const handleZoomIn = useCallback(() => {
    reactFlowInstance.current?.zoomIn({ duration: 200 });
  }, []);

  const handleZoomOut = useCallback(() => {
    reactFlowInstance.current?.zoomOut({ duration: 200 });
  }, []);

  const handleNodeClick = useCallback(
    (_event: React.MouseEvent, node: PlanNodeType) => {
      setSelectedNodeId(node.id);

      // Visually toggle selection state
      setNodes((nds) =>
        nds.map((n) => ({
          ...n,
          data: {
            ...n.data,
            isSelected: n.id === node.id,
          },
        }))
      );

      const plan = node.data?.plan;
      if (plan) {
        onNodeSelect?.(plan);

        // Mitigation T-02-06: Construct canonical relative path inside .planning/phases
        const phaseSlug = phase?.slug || (phase?.number ? `0${phase.number}`.slice(-2) : 'phase');
        const planDocPath = getPlanDocumentPath(phaseSlug, plan.id);
        openDocument(planDocPath);
      }
    },
    [phase, onNodeSelect, openDocument, setNodes]
  );

  return (
    <div ref={containerRef} className="w-full h-full min-h-[550px] relative flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <GraphToolbar
        currentDirection={direction}
        onApplyLayout={handleApplyLayout}
        onFitView={handleFitView}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        showMinimap={showMinimap}
        onToggleMinimap={toggleMinimap}
      />

      <div className="flex-1 w-full h-full relative min-h-[500px]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          style={{ width: '100%', height: '100%', minHeight: '500px' }}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          onInit={(instance) => {
            reactFlowInstance.current = instance;
          }}
          onNodeClick={handleNodeClick}
          nodesDraggable={true}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.2}
          maxZoom={1.8}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="var(--border-subtle)" gap={20} size={1.5} />
          <Controls
            className="!bg-[var(--bg-surface)] !border !border-[var(--border-subtle)] !rounded-lg !shadow-xl [&>button]:!bg-[var(--bg-muted)] [&>button]:!border-[var(--border-subtle)] [&>button]:!text-[var(--text-primary)] [&>button:hover]:!bg-[var(--accent-primary)]/20"
            showInteractive={false}
          />
        </ReactFlow>

        {/* Themed Minimap Housing Docked in Bottom Right */}
        {showMinimap && (
          <div className="absolute bottom-4 right-4 z-20">
            <ThemedMinimapHousing
              driver={viewportDriver}
              nodes={radarNodes}
              edges={radarEdges}
              size={{ width: 220, height: 140 }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
