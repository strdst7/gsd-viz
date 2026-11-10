import React, { useState, useMemo, useRef, useCallback } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { UniverseScene } from './scene/UniverseScene.tsx';
import { buildUniverseGraphData } from './universe-adapter.ts';
import { SpatialNode3D } from './types.ts';
import { CameraControllerRef } from './interaction/CameraController.tsx';
import {
  RotateCcw,
  Sun,
  Activity,
  Layers,
  Sparkles,
  Info,
} from 'lucide-react';

export interface SpatialUniverseViewProps {
  className?: string;
}

export const SpatialUniverseView: React.FC<SpatialUniverseViewProps> = ({
  className = 'w-full h-full relative min-h-[560px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-inner',
}) => {
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const openDocument = useProjectStore((s) => s.openDocument);

  const cameraRef = useRef<CameraControllerRef>(null);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<SpatialNode3D | null>(null);
  const [scope, setScope] = useState<'phase' | 'project'>('phase');

  // Find active phase object
  const activePhase = useMemo(() => {
    if (!projectSnapshot?.phases) return null;
    return (
      projectSnapshot.phases.find(
        (p) =>
          p.slug === selectedPhaseId ||
          String(p.number) === selectedPhaseId ||
          p.name === selectedPhaseId
      ) || projectSnapshot.phases[0] || null
    );
  }, [projectSnapshot?.phases, selectedPhaseId]);

  // Construct 3D universe nodes and links
  const graphData = useMemo(() => {
    const targetPhase = scope === 'phase' ? activePhase : null;
    return buildUniverseGraphData(targetPhase, projectSnapshot);
  }, [scope, activePhase, projectSnapshot]);

  // Handle node selection, camera focus, and markdown preview drawer linkage
  const handleNodeClick = useCallback(
    (node: SpatialNode3D) => {
      setSelectedNodeId(node.id);

      // 1. Smoothly fly camera to focused node coordinates
      if (cameraRef.current) {
        const [nx, ny, nz] = node.position;
        // Offset camera along Z/Y vector to frame the node nicely
        const camTarget: [number, number, number] = [nx, ny + 15, nz + 40];
        const lookTarget: [number, number, number] = [nx, ny, nz];
        cameraRef.current.flyTo(camTarget, lookTarget, 900);
      }

      // 2. Open slide-over markdown drawer with target document path (T-08-07 mitigation)
      const docPath = node.metadata?.documentPath as string | undefined;
      if (docPath) {
        openDocument(docPath);
      }
    },
    [openDocument]
  );

  const handleResetCamera = useCallback(() => {
    setSelectedNodeId(null);
    if (cameraRef.current) {
      cameraRef.current.resetCamera();
    }
  }, []);

  const handleCenterSun = useCallback(() => {
    setSelectedNodeId('project-root');
    if (cameraRef.current) {
      cameraRef.current.flyTo([0, 30, 80], [0, 0, 0], 800);
    }
  }, []);

  return (
    <div className={className}>
      {/* 3D Scene Viewport */}
      <UniverseScene
        nodes={graphData.nodes}
        links={graphData.links}
        selectedNodeId={selectedNodeId}
        onNodeClick={handleNodeClick}
        onNodeHover={setHoveredNode}
        cameraRef={cameraRef}
      />

      {/* Floating HUD Controls Overlay */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2 bg-slate-900/80 backdrop-blur-md border border-slate-800 p-1.5 rounded-xl shadow-2xl">
        <button
          type="button"
          onClick={() => setScope((s) => (s === 'phase' ? 'project' : 'phase'))}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            scope === 'project'
              ? 'bg-purple-600 text-white shadow-md'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
          title="Toggle Phase Constellation vs Whole Project Universe"
        >
          <Layers className="h-3.5 w-3.5" />
          <span>{scope === 'phase' ? 'Phase Scope' : 'Whole Cosmos'}</span>
        </button>

        <button
          type="button"
          onClick={handleCenterSun}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-amber-300 hover:text-amber-100 hover:bg-amber-950/40 transition-colors"
          title="Fly to Project Sun Core"
        >
          <Sun className="h-3.5 w-3.5 text-amber-400" />
          <span>Solar Core</span>
        </button>

        <button
          type="button"
          onClick={handleResetCamera}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          title="Reset Orbit & Camera Orientation"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Orbit</span>
        </button>
      </div>

      {/* Top Left Universe Stats HUD */}
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-1 bg-slate-900/75 backdrop-blur-md border border-slate-800/80 px-3 py-2 rounded-xl text-xs shadow-lg pointer-events-none">
        <div className="flex items-center gap-1.5 font-bold text-cyan-400">
          <Sparkles className="h-3.5 w-3.5" />
          <span>3D Spatial Universe</span>
        </div>
        <div className="flex items-center gap-3 text-slate-400 font-mono text-[11px]">
          <span>Nodes: {graphData.nodes.length}</span>
          <span>Beams: {graphData.links.length}</span>
        </div>
      </div>

      {/* Bottom Floating Hover Status Badge */}
      {hoveredNode && (
        <div className="absolute bottom-4 left-4 z-10 flex items-center gap-2 bg-slate-900/90 backdrop-blur-md border border-cyan-500/40 px-3 py-1.5 rounded-xl text-xs text-slate-200 shadow-xl pointer-events-none animate-in fade-in duration-150">
          <Activity className="h-3.5 w-3.5 text-cyan-400" />
          <span className="font-semibold text-white">{hoveredNode.name}</span>
          <span className="text-slate-400 font-mono capitalize">({hoveredNode.tier} • {hoveredNode.status})</span>
          <Info className="h-3 w-3 text-slate-500" />
          <span className="text-[11px] text-slate-400">Click to focus camera & open spec</span>
        </div>
      )}
    </div>
  );
};
