import React from 'react';
import { Html } from '@react-three/drei';
import { SpatialNode3D } from '../types';
import { CheckCircle2, Clock, AlertCircle } from 'lucide-react';

export interface NodeLabelOverlayProps {
  nodes: SpatialNode3D[];
  selectedNodeId?: string | null;
  onNodeClick?: (node: SpatialNode3D) => void;
  maxLabelDistance?: number;
}

export const NodeLabelOverlay: React.FC<NodeLabelOverlayProps> = ({
  nodes,
  selectedNodeId,
  onNodeClick,
  maxLabelDistance = 380,
}) => {
  // Only render HTML labels for root, milestone, and phase nodes or currently selected node
  // to avoid DOM bloat and satisfy T-08-08 mitigation
  const labeledNodes = nodes.filter(
    (n) =>
      n.tier === 'root' ||
      n.tier === 'phase' ||
      n.tier === 'milestone' ||
      n.id === selectedNodeId
  );

  return (
    <group name="node-labels">
      {labeledNodes.map((node) => {
        const isSelected = selectedNodeId === node.id;
        const [x, y, z] = node.position;
        const isPhase = node.tier === 'phase';
        const isRoot = node.tier === 'root';

        return (
          <group key={node.id} position={[x, y + (node.radius || 2) + 2.5, z]}>
            <Html
              center
              distanceFactor={maxLabelDistance}
              style={{
                pointerEvents: 'auto',
                userSelect: 'none',
                transform: 'translate3d(0,0,0)',
              }}
            >
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onNodeClick?.(node);
                }}
                className={`
                  flex items-center gap-1.5 px-2 py-1 rounded-lg backdrop-blur-md transition-all duration-150 cursor-pointer text-xs whitespace-nowrap shadow-lg border
                  ${
                    isSelected
                      ? 'bg-cyan-500/90 text-slate-950 font-bold border-cyan-300 ring-2 ring-cyan-400/60 scale-110'
                      : isRoot
                        ? 'bg-amber-950/80 text-amber-200 border-amber-500/50 hover:bg-amber-900/90'
                        : isPhase
                          ? 'bg-slate-900/85 text-slate-200 border-slate-700/80 hover:border-cyan-500/70 hover:bg-slate-800'
                          : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:border-slate-600'
                  }
                `}
              >
                {node.status === 'completed' && (
                  <CheckCircle2 className={`h-3 w-3 ${isSelected ? 'text-slate-950' : 'text-emerald-400'}`} />
                )}
                {node.status === 'in-progress' && (
                  <Clock className={`h-3 w-3 ${isSelected ? 'text-slate-950' : 'text-cyan-400 animate-spin'}`} />
                )}
                {node.status === 'blocked' && (
                  <AlertCircle className={`h-3 w-3 ${isSelected ? 'text-slate-950' : 'text-rose-400'}`} />
                )}
                <span className="truncate max-w-[140px] font-medium">{node.name}</span>
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
};
