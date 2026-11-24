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
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout';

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
      <div
        className={`absolute top-4 right-4 z-10 flex items-center gap-2 p-1.5 border shadow-2xl ${
          isWipeout
            ? 'bg-white border-2 border-black rounded-none shadow-md'
            : 'bg-slate-900/80 backdrop-blur-md border-slate-800 rounded-xl'
        }`}
      >
        <button
          type="button"
          onClick={() => setScope((s) => (s === 'phase' ? 'project' : 'phase'))}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-all ${
            scope === 'project'
              ? isWipeout
                ? 'bg-[#ff001e] text-white font-bold'
                : 'bg-purple-600 text-white shadow-md rounded-lg'
              : isWipeout
              ? 'text-black hover:bg-neutral-100 font-bold font-mono-tech'
              : 'text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg'
          }`}
          title="Toggle Phase Constellation vs Whole Project Universe"
        >
          <Layers className="h-3.5 w-3.5" />
          <span>{scope === 'phase' ? 'Phase Scope' : 'Whole Cosmos'}</span>
        </button>

        <button
          type="button"
          onClick={handleCenterSun}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors ${
            isWipeout
              ? 'text-amber-800 hover:bg-amber-50 font-bold font-mono-tech'
              : 'text-amber-300 hover:text-amber-100 hover:bg-amber-950/40 rounded-lg'
          }`}
          title="Fly to Project Sun Core"
        >
          <Sun className="h-3.5 w-3.5 text-amber-500" />
          <span>Solar Core</span>
        </button>

        <button
          type="button"
          onClick={handleResetCamera}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors ${
            isWipeout
              ? 'text-black hover:bg-neutral-100 font-bold font-mono-tech'
              : 'text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg'
          }`}
          title="Reset Orbit & Camera Orientation"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Orbit</span>
        </button>
      </div>

      {/* Top Left Universe Stats HUD */}
      <div
        className={`absolute top-4 left-4 z-10 flex flex-col gap-1 border px-3 py-2 text-xs shadow-lg pointer-events-none ${
          isWipeout
            ? 'bg-white border-2 border-black rounded-none shadow-md'
            : 'bg-slate-900/75 backdrop-blur-md border-slate-800/80 rounded-xl'
        }`}
      >
        <div className={`flex items-center gap-1.5 font-bold ${isWipeout ? 'text-[#ff001e] font-condensed uppercase tracking-wider' : 'text-cyan-400'}`}>
          <Sparkles className="h-3.5 w-3.5" />
          <span>3D Spatial Universe</span>
        </div>
        <div className={`flex items-center gap-3 font-mono text-[11px] ${isWipeout ? 'text-neutral-700 font-mono-tech' : 'text-slate-400'}`}>
          <span>Nodes: {graphData.nodes.length}</span>
          <span>Beams: {graphData.links.length}</span>
        </div>
      </div>

      {/* Bottom Floating Hover Status Badge */}
      {hoveredNode && (
        <div
          className={`absolute bottom-4 left-4 z-10 flex items-center gap-2 border px-3 py-1.5 text-xs shadow-xl pointer-events-none animate-in fade-in duration-150 ${
            isWipeout
              ? 'bg-white border-2 border-[#ff001e] text-black font-mono-tech'
              : 'bg-slate-900/90 backdrop-blur-md border-cyan-500/40 rounded-xl text-slate-200'
          }`}
        >
          <Activity className={`h-3.5 w-3.5 ${isWipeout ? 'text-[#ff001e]' : 'text-cyan-400'}`} />
          <span className={`font-semibold ${isWipeout ? 'text-black font-bold' : 'text-white'}`}>{hoveredNode.name}</span>
          <span className={`font-mono capitalize ${isWipeout ? 'text-neutral-600' : 'text-slate-400'}`}>
            ({hoveredNode.tier} • {hoveredNode.status})
          </span>
          <Info className="h-3 w-3 text-neutral-400" />
          <span className={`text-[11px] ${isWipeout ? 'text-neutral-600' : 'text-slate-400'}`}>Click to focus camera & open spec</span>
        </div>
      )}
    </div>
  );
};
