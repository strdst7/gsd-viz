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
  className = 'w-full h-full relative min-h-[560px] rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-inner text-[var(--text-primary)]',
}) => {
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const openDocument = useProjectStore((s) => s.openDocument);

  const cameraRef = useRef<CameraControllerRef>(null);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<SpatialNode3D | null>(null);
  const [scope, setScope] = useState<'phase' | 'project'>('phase');

  const selectedMilestoneId = useProjectStore((s) => s.selectedMilestoneId);

  // Find active phase object
  const activePhase = useMemo(() => {
    if (!projectSnapshot?.phases) return null;
    const activeMilestone = projectSnapshot.milestones?.find((m) => m.id === selectedMilestoneId);
    const candidatePhases = (activeMilestone && activeMilestone.phases.length > 0)
      ? activeMilestone.phases
      : projectSnapshot.phases;

    return (
      candidatePhases.find(
        (p) =>
          p.slug === selectedPhaseId ||
          String(p.number) === String(selectedPhaseId) ||
          p.name === selectedPhaseId
      ) ||
      projectSnapshot.phases.find(
        (p) =>
          p.slug === selectedPhaseId ||
          String(p.number) === String(selectedPhaseId) ||
          p.name === selectedPhaseId
      ) ||
      candidatePhases[0] ||
      projectSnapshot.phases[0] ||
      null
    );
  }, [projectSnapshot, selectedPhaseId, selectedMilestoneId]);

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
        className="absolute top-4 right-4 z-10 flex items-center gap-2 p-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur-md rounded-xl shadow-2xl text-[var(--text-primary)]"
      >
        <button
          type="button"
          onClick={() => setScope((s) => (s === 'phase' ? 'project' : 'phase'))}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-all rounded-lg cursor-pointer ${
            scope === 'project'
              ? 'bg-[var(--accent-primary)] text-[var(--bg-canvas)] font-bold shadow-md'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]'
          }`}
          title="Toggle Phase Constellation vs Whole Project Universe"
        >
          <Layers className="h-3.5 w-3.5" />
          <span>{scope === 'phase' ? 'Phase Scope' : 'Whole Cosmos'}</span>
        </button>

        <button
          type="button"
          onClick={handleCenterSun}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer text-amber-400 hover:text-amber-200 hover:bg-amber-950/40 rounded-lg"
          title="Fly to Project Sun Core"
        >
          <Sun className="h-3.5 w-3.5 text-amber-500" />
          <span>Solar Core</span>
        </button>

        <button
          type="button"
          onClick={handleResetCamera}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] rounded-lg"
          title="Reset Orbit & Camera Orientation"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Orbit</span>
        </button>
      </div>

      {/* Top Left Universe Stats HUD */}
      <div
        className="absolute top-4 left-4 z-10 flex flex-col gap-1 border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur-md rounded-xl px-3 py-2 text-xs shadow-lg pointer-events-none text-[var(--text-primary)]"
      >
        <div className="flex items-center gap-1.5 font-bold text-[var(--accent-primary)]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>3D Spatial Universe</span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--text-muted)]">
          <span>Nodes: {graphData.nodes.length}</span>
          <span>Beams: {graphData.links.length}</span>
        </div>
      </div>

      {/* Bottom Floating Hover Status Badge */}
      {hoveredNode && (
        <div
          className="absolute bottom-4 left-4 z-10 flex items-center gap-2 border border-[var(--accent-primary)]/40 bg-[var(--bg-surface)]/90 backdrop-blur-md rounded-xl px-3 py-1.5 text-xs shadow-xl pointer-events-none animate-in fade-in duration-150 text-[var(--text-primary)]"
        >
          <Activity className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          <span className="font-semibold text-[var(--text-primary)]">{hoveredNode.name}</span>
          <span className="font-mono capitalize text-[var(--text-muted)]">
            ({hoveredNode.tier} • {hoveredNode.status})
          </span>
          <Info className="h-3 w-3 text-[var(--text-muted)]" />
          <span className="text-[11px] text-[var(--text-muted)]">Click to focus camera & open spec</span>
        </div>
      )}
    </div>
  );
};
