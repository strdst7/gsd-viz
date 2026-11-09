import React, { useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { Phase, Plan } from '@gsd-viz/shared';
import { PlanCardNode } from './PlanCardNode.tsx';
import { buildGraphNodesAndEdges } from './graph-utils.ts';
import type { PlanNodeType } from './graph-types.ts';

const nodeTypes: NodeTypes = {
  planNode: PlanCardNode,
};

export interface GraphCanvasProps {
  phase: Phase;
  onNodeSelect?: (plan: Plan) => void;
}

export const GraphCanvas: React.FC<GraphCanvasProps> = ({ phase, onNodeSelect }) => {
  // Memoize graph elements calculation (Mitigation T-02-05)
  const initialElements = useMemo(() => {
    return buildGraphNodesAndEdges(phase, onNodeSelect);
  }, [phase, onNodeSelect]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialElements.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialElements.edges);

  // Sync state if phase data changes externally (SSE updates)
  React.useEffect(() => {
    const updated = buildGraphNodesAndEdges(phase, onNodeSelect);
    setNodes(updated.nodes);
    setEdges(updated.edges);
  }, [phase, onNodeSelect, setNodes, setEdges]);

  return (
    <div className="w-full h-full relative bg-slate-950">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        onNodeClick={(_event, node) => {
          const planNode = node as PlanNodeType;
          if (planNode.data?.plan) {
            onNodeSelect?.(planNode.data.plan);
          }
        }}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={1.8}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#334155" gap={20} size={1.5} />
        <Controls
          className="!bg-slate-900/90 !border !border-slate-800 !rounded-lg !shadow-xl [&>button]:!bg-slate-800 [&>button]:!border-slate-700 [&>button]:!text-slate-300 [&>button:hover]:!bg-slate-700"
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
                return '#06b6d4';
              case 'blocked':
                return '#f43f5e';
              default:
                return '#475569';
            }
          }}
          maskColor="rgba(2, 6, 23, 0.75)"
          className="!bg-slate-900/90 !border !border-slate-800 !rounded-xl overflow-hidden shadow-2xl"
        />
      </ReactFlow>
    </div>
  );
};
