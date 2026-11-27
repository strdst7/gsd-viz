import React, { useState, useEffect } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { Header } from './Header.tsx';
import { Sidebar } from './Sidebar.tsx';
import { ViewModeTabs, type ViewMode } from './ViewModeTabs.tsx';
import { PlanInspectorDrawer } from '../drawer/PlanInspectorDrawer.tsx';
import { MarkdownDrawer } from '../drawer/MarkdownDrawer.tsx';
import { HealthStationModal } from '../health/HealthStationModal.tsx';
import { BottomTelemetryBar } from './BottomTelemetryBar.tsx';
import { playTelemetrySound, toggleSound } from '../wipeout/telemetry-sound.ts';
import { GraphPluginRegistry } from '../graph/plugins/registry.ts';
import { GraphPluginErrorBoundary } from '../graph/plugins/GraphPluginErrorBoundary.tsx';
import { registerDefaultGraphPlugins } from '../graph/plugins/init.ts';

// Initialize default graph plugins
registerDefaultGraphPlugins();

// Specialized Views
import { FleetOverview } from '../fleet/FleetOverview.tsx';
import { GraphCanvas } from '../graph/GraphCanvas.tsx';
import { SpatialUniverseView } from '../graph3d/SpatialUniverseView.tsx';
import { MacroGraphCanvas } from '../graph/macro/MacroGraphCanvas.tsx';
import { KanbanBoard } from '../temporal/kanban/KanbanBoard.tsx';
import { GanttChart } from '../temporal/gantt/GanttChart.tsx';
import { WorkloadMatrix } from '../temporal/workload/WorkloadMatrix.tsx';
import { ProjectTreeView } from '../views/tree/ProjectTreeView.tsx';
import { ProjectListView } from '../views/list/ProjectListView.tsx';
import { PhaseDashboard } from '../dashboard/PhaseDashboard.tsx';
import { FlightRecorderView } from '../provenance/FlightRecorderView.tsx';

export interface MasterLayoutProps {
  onOpenPalette?: () => void;
  className?: string;
}

export const MasterLayout: React.FC<MasterLayoutProps> = ({
  onOpenPalette,
  className = '',
}) => {
  const [activeView, setActiveView] = useState<ViewMode>('graph');
  const [isHudOpen, setIsHudOpen] = useState(false);
  const [isHealthOpen, setIsHealthOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  // Global Keyboard Shortcuts
  // [Tab]: Toggle Plan HUD Inspector
  // [/]: Open Command Palette
  // [H] / [h]: Toggle Health Station
  // [M] / [m]: Toggle Audio
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement)?.isContentEditable
      ) {
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        playTelemetrySound('click');
        setIsHudOpen((prev) => !prev);
      } else if (e.key === '/') {
        e.preventDefault();
        playTelemetrySound('click');
        if (onOpenPalette) onOpenPalette();
      } else if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        playTelemetrySound('click');
        setIsHealthOpen((prev) => !prev);
      } else if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleSound();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onOpenPalette]);

  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const selectedMilestoneId = useProjectStore((s) => s.selectedMilestoneId);

  // Active phase resolution
  const activePhase = React.useMemo(() => {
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

  // Render active primary view
  const renderViewport = () => {
    // Check if activeView corresponds to a registered graph plugin
    const pluginId = activeView === '3d' ? 'cosmos' : activeView;
    const registeredPlugin = GraphPluginRegistry.get(pluginId);

    if (registeredPlugin) {
      const PluginComponent = registeredPlugin.component;
      return (
        <GraphPluginErrorBoundary
          pluginId={registeredPlugin.id}
          pluginName={registeredPlugin.label}
          onReset={() => setActiveView('graph')}
        >
          <PluginComponent
            phase={activePhase!}
            onNodeSelect={(plan: any) => {
              if (plan?.id) {
                setSelectedPlanId(plan.id);
                setIsHudOpen(true);
              }
            }}
          />
        </GraphPluginErrorBoundary>
      );
    }

    switch (activeView) {
      case 'fleet':
        return <FleetOverview />;
      case 'flight':
        return <FlightRecorderView />;
      case 'grid':
        return <PhaseDashboard />;
      case 'kanban':
        return <KanbanBoard />;
      case 'gantt':
        return (
          <GanttChart
            phase={activePhase!}
            onSelectPlan={(id) => {
              setSelectedPlanId(id);
              setIsHudOpen(true);
            }}
          />
        );
      case 'workload':
        return <WorkloadMatrix plans={activePhase?.plans || []} />;
      case 'tree':
        return <ProjectTreeView />;
      case 'list':
        return <ProjectListView />;
      default:
        return (
          <GraphPluginErrorBoundary
            pluginId="graph"
            pluginName="2D Graph"
            onReset={() => setActiveView('graph')}
          >
            <GraphCanvas
              phase={activePhase!}
              onNodeSelect={(plan) => {
                setSelectedPlanId(plan.id);
                setIsHudOpen(true);
              }}
            />
          </GraphPluginErrorBoundary>
        );
    }
  };

  return (
    <div
      className={`flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans transition-colors duration-150 ${className}`}
    >
      {/* Universal Header */}
      <Header
        onOpenPalette={onOpenPalette}
        onToggleHud={() => setIsHudOpen((prev) => !prev)}
        onOpenHealth={() => setIsHealthOpen(true)}
      />

      {/* Main Container */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Phase & Milestone Sidebar */}
        <Sidebar />

        {/* Center Main Viewport */}
        <main className="flex-1 flex flex-col overflow-hidden bg-[var(--bg-canvas)] relative">
          {/* Universal View Mode Navigation Tabs */}
          <div className="h-10 min-h-[40px] max-h-10 px-2 sm:px-4 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-sm z-10 overflow-x-auto select-none">
            <ViewModeTabs activeView={activeView} onViewChange={setActiveView} />
          </div>

          {/* Active Viewport Component */}
          <div className="flex-1 overflow-hidden relative">
            {renderViewport()}
          </div>
        </main>

        {/* Universal Plan/Vessel Telemetry HUD Drawer */}
        <PlanInspectorDrawer
          isOpen={isHudOpen}
          onClose={() => setIsHudOpen(false)}
          selectedPlanId={selectedPlanId}
        />

        {/* Markdown Document Inspection Drawer */}
        <MarkdownDrawer />

        {/* GSD Health Station Modal */}
        <HealthStationModal
          isOpen={isHealthOpen}
          onClose={() => setIsHealthOpen(false)}
        />
      </div>

      {/* Universal Bottom Telemetry Bar */}
      <BottomTelemetryBar
        onToggleHud={() => setIsHudOpen((prev) => !prev)}
        onOpenHealth={() => setIsHealthOpen(true)}
      />
    </div>
  );
};
