import React, { useMemo, useState, useCallback, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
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

  // Compute base graph elements and apply initial Dagre layout
  const initialElements = useMemo(() => {
    const raw = buildGraphNodesAndEdges(phase, onNodeSelect);
    return getLayoutedElements<PlanNodeType, DependencyEdgeType>(raw.nodes, raw.edges, defaultDirection);
  }, [phase, onNodeSelect, defaultDirection]);

  const [nodes, setNodes, onNodesChange] = useNodesState<PlanNodeType>(initialElements.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<DependencyEdgeType>(initialElements.edges);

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

  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout';

  return (
    <div className={`w-full h-full min-h-[550px] relative flex flex-col ${isWipeout ? 'bg-[#f7f9fb]' : 'bg-slate-950'}`}>
      <GraphToolbar
        currentDirection={direction}
        onApplyLayout={handleApplyLayout}
        onFitView={handleFitView}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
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
        <Background color={isWipeout ? '#d1d5db' : '#334155'} gap={20} size={1.5} />
        <Controls
          className={
            isWipeout
              ? '!bg-white !border-2 !border-black !rounded-none !shadow-md [&>button]:!bg-white [&>button]:!border-black [&>button]:!text-black [&>button:hover]:!bg-neutral-200'
              : '!bg-slate-900/90 !border !border-slate-800 !rounded-lg !shadow-xl [&>button]:!bg-slate-800 [&>button]:!border-slate-700 [&>button]:!text-slate-300 [&>button:hover]:!bg-slate-700'
          }
          showInteractive={false}
        />
        <MiniMap
          nodeStrokeWidth={3}
          nodeColor={(node) => {
            const planNode = node as PlanNodeType;
            switch (planNode.data?.plan?.status) {
              case 'completed':
                return '#10b981';
              case 'in-progress':
                return isWipeout ? '#ff001e' : '#06b6d4';
              case 'blocked':
                return '#f43f5e';
              default:
                return isWipeout ? '#9ca3af' : '#475569';
            }
          }}
          maskColor={isWipeout ? 'rgba(255, 255, 255, 0.7)' : 'rgba(2, 6, 23, 0.75)'}
          className={
            isWipeout
              ? '!bg-white !border-2 !border-black !rounded-none overflow-hidden shadow-lg'
              : '!bg-slate-900/90 !border !border-slate-800 !rounded-xl overflow-hidden shadow-2xl'
          }
        />
      </ReactFlow>
      </div>
    </div>
  );
};
