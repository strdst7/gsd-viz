import React, { useState } from 'react';
import type { Plan } from '@gsd-viz/shared';
import type { ViewMode } from '../../layout/ViewModeTabs.tsx';
import { useProjectStore } from '../../../store/project-store.ts';
import { playTelemetrySound } from '../telemetry-sound.ts';
import { DottedMeter } from '../DottedMeter.tsx';
import { DashedProgressBar } from '../DashedProgressBar.tsx';
import { HudBrackets } from '../HudBrackets.tsx';
import { TechBorderCorners } from '../TechBorderCorners.tsx';
import { getPlanDocumentPath } from '../../../utils/plan-path.ts';

// Specialized Views
import { FleetOverview } from '../../fleet/FleetOverview.tsx';
import { GraphCanvas } from '../../graph/GraphCanvas.tsx';
import { SpatialUniverseView } from '../../graph3d/SpatialUniverseView.tsx';
import { MacroGraphCanvas } from '../../graph/macro/MacroGraphCanvas.tsx';
import { KanbanBoard } from '../../temporal/kanban/KanbanBoard.tsx';
import { GanttChart } from '../../temporal/gantt/GanttChart.tsx';
import { WorkloadMatrix } from '../../temporal/workload/WorkloadMatrix.tsx';
import { ProjectTreeView } from '../../views/tree/ProjectTreeView.tsx';
import { ProjectListView } from '../../views/list/ProjectListView.tsx';

export interface WipeoutTelemetryClusterProps {
  viewMode?: ViewMode;
  onSelectPlan?: (planId: string) => void;
  selectedPlanId?: string | null;
  className?: string;
}

export const WipeoutTelemetryCluster: React.FC<WipeoutTelemetryClusterProps> = ({
  viewMode = 'grid',
  onSelectPlan,
  selectedPlanId,
  className = '',
}) => {
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isDark = activeTheme === 'wipeout_dark';
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const openDocument = useProjectStore((s) => s.openDocument);
  const simulatedPlanStatuses = useProjectStore((s) => s.simulatedPlanStatuses);

  const [filterQuery, setFilterQuery] = useState('');

  // Find active phase
  const activePhase = React.useMemo(() => {
    if (!projectSnapshot?.phases) return null;
    return (
      projectSnapshot.phases.find(
        (p) =>
          p.slug === selectedPhaseId ||
          String(p.number) === selectedPhaseId ||
          p.name === selectedPhaseId
      ) ||
      projectSnapshot.phases[0] ||
      null
    );
  }, [projectSnapshot?.phases, selectedPhaseId]);

  const plans = activePhase?.plans || [];
  const completedPlans = plans.filter((p) => {
    const status = simulatedPlanStatuses[p.id] || p.status;
    return status === 'completed';
  }).length;

  const allTasks = plans.flatMap((p) => p.tasks || []);
  const completedTasks = allTasks.filter((t) => t.status === 'completed').length;
  const taskPercent = allTasks.length > 0 ? Math.round((completedTasks / allTasks.length) * 100) : 0;
  const planPercent = plans.length > 0 ? Math.round((completedPlans / plans.length) * 100) : 0;

  // Filtered plans
  const filteredPlans = React.useMemo(() => {
    if (!filterQuery.trim()) return plans;
    const q = filterQuery.toLowerCase();
    return plans.filter(
      (p) =>
        p.id.toLowerCase().includes(q) ||
        (p.objective && p.objective.toLowerCase().includes(q)) ||
        String(p.wave).includes(q)
    );
  }, [plans, filterQuery]);

  const handleRowClick = (plan: Plan) => {
    playTelemetrySound('click');
    if (onSelectPlan) {
      onSelectPlan(plan.id);
    }
    if (activePhase) {
      const phaseSlug = activePhase.slug || String(activePhase.number);
      openDocument(getPlanDocumentPath(phaseSlug, plan.id));
    }
  };

  // If view is grid (Phase HUD), render the Wipeout Leaderboard Table
  const isOverview = viewMode === 'grid';

  return (
    <section
      className={`flex-1 flex flex-col space-y-4 p-4 overflow-y-auto select-none ${className}`}
      role="region"
      aria-label="Wipeout Telemetry Workspace Cluster"
    >
      {/* 3 Top Enterprise KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-shrink-0">
        {/* Metric 1: Active Phase Plans (DottedMeter) */}
        <div
          className={`border-2 p-3.5 relative tech-border-corners shadow-sm hover:shadow transition-shadow ${
            isDark
              ? 'bg-[#12141a] border-white text-white'
              : 'bg-white border-black text-black'
          }`}
        >
          <TechBorderCorners />
          <div
            className={`flex items-center justify-between text-[10px] font-bold tracking-widest uppercase font-mono-tech ${
              isDark ? 'text-gray-300' : 'text-neutral-800'
            }`}
          >
            <span>■ ACTIVE PHASE PLANS</span>
            <span
              className={`font-condensed text-xs font-black ${
                isDark ? 'text-white' : 'text-black'
              }`}
            >
              {planPercent >= 100 ? 'PHASE COMPLETE' : 'IN EXECUTION'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div
              className={`font-condensed font-black text-3xl tracking-tight ${
                isDark ? 'text-white' : 'text-black'
              }`}
            >
              {completedPlans}{' '}
              <span className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-neutral-800'}`}>
                / {plans.length} PLANS
              </span>
            </div>
            <div className="text-xs font-bold text-[#ff001e] font-mono-tech">
              {planPercent}% DONE
            </div>
          </div>
          <div
            className={`mt-2.5 border-t pt-1.5 flex items-center justify-between ${
              isDark ? 'border-neutral-700' : 'border-neutral-300'
            }`}
          >
            <DottedMeter value={planPercent} max={100} height={12} className="flex-1 mr-2" />
            <span
              className={`font-mono-tech text-[10px] font-bold ${
                isDark ? 'text-white' : 'text-black'
              }`}
            >
              {planPercent}%
            </span>
          </div>
        </div>

        {/* Metric 2: Verification & Task Health (Checklist Ratio & Medal) */}
        <div
          className={`border-2 p-3.5 relative tech-border-corners shadow-sm ${
            isDark
              ? 'bg-[#12141a] border-white text-white'
              : 'bg-white border-black text-black'
          }`}
        >
          <TechBorderCorners />
          <div
            className={`flex items-center justify-between text-[10px] font-bold tracking-widest uppercase font-mono-tech ${
              isDark ? 'text-gray-300' : 'text-neutral-800'
            }`}
          >
            <span>■ VERIFICATION & TASKS</span>
            <span className="text-emerald-500 font-condensed font-extrabold text-xs">
              {taskPercent >= 100 ? 'VERIFIED' : taskPercent > 50 ? 'PARTIAL' : 'PENDING'}
            </span>
          </div>
          <div className="mt-1 flex items-center space-x-3">
            {/* Wipeout Green Medal circular badge */}
            <div
              className={`w-10 h-10 rounded-full bg-[#0d8744] flex items-center justify-center text-white border-2 shadow flex-shrink-0 ${
                isDark ? 'border-white' : 'border-black'
              }`}
            >
              <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
              </svg>
            </div>
            <div className="truncate">
              <div
                className={`font-condensed font-black text-2xl leading-none ${
                  isDark ? 'text-white' : 'text-black'
                }`}
              >
                {taskPercent >= 100 ? 'ALL VERIFIED' : `${taskPercent}% VERIFIED`}
              </div>
              <div
                className={`text-[11px] font-mono-tech font-semibold ${
                  isDark ? 'text-gray-300' : 'text-neutral-800'
                }`}
              >
                {completedTasks}/{allTasks.length} TASKS VERIFIED
              </div>
            </div>
          </div>
          <div
            className={`mt-2.5 border-t pt-1 flex justify-between text-[10px] font-mono-tech ${
              isDark ? 'border-neutral-700 text-gray-300' : 'border-neutral-300 text-neutral-800'
            }`}
          >
            <span>
              TOTAL PLANS: <strong className={isDark ? 'text-white' : 'text-black'}>{plans.length} REGISTERED</strong>
            </span>
            <span className="text-emerald-500 font-bold">{taskPercent}% MET</span>
          </div>
        </div>

        {/* Metric 3: Phase Execution Progress (DashedProgressBar) */}
        <div
          className={`border-2 p-3.5 relative tech-border-corners shadow-sm ${
            isDark
              ? 'bg-[#12141a] border-white text-white'
              : 'bg-white border-black text-black'
          }`}
        >
          <TechBorderCorners />
          <div
            className={`flex items-center justify-between text-[10px] font-bold tracking-widest uppercase font-mono-tech ${
              isDark ? 'text-gray-300' : 'text-neutral-800'
            }`}
          >
            <span>■ PHASE PROGRESS</span>
            <span className="text-[#ff001e] font-mono-tech text-xs uppercase">{activePhase?.status || 'PLANNED'}</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div
              className={`font-condensed font-black text-3xl tracking-tight ${
                isDark ? 'text-white' : 'text-black'
              }`}
            >
              {planPercent}%{' '}
              <span className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-neutral-800'}`}>COMPLETION</span>
            </div>
            <div
              className={`text-xs font-bold font-mono-tech ${
                isDark ? 'text-white' : 'text-black'
              }`}
            >
              PHASE {activePhase?.number || 1}
            </div>
          </div>
          <div
            className={`mt-2.5 border-t pt-1.5 ${
              isDark ? 'border-neutral-700' : 'border-neutral-300'
            }`}
          >
            <DashedProgressBar
              percentage={planPercent}
              segments={10}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* Main View Area: Either Fleet Overview, Live Telemetry Matrix, or Specialized Canvas */}
      {isOverview ? (
        <div className="flex-1 flex flex-col gap-4 min-h-0">
          <FleetOverview />
          <div
            className={`border-2 p-4 relative shadow-sm flex-1 flex flex-col min-h-0 ${
              isDark
                ? 'bg-[#12141a] border-white text-white'
                : 'bg-white border-black text-black'
            }`}
          >
          {/* Table Header & Search Filter */}
          <div
            className={`flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 border-b-2 mb-3 gap-2 flex-shrink-0 ${
              isDark ? 'border-white' : 'border-black'
            }`}
          >
            <div>
              <div
                className={`text-[10px] font-bold tracking-widest uppercase font-mono-tech ${
                  isDark ? 'text-gray-300' : 'text-neutral-800'
                }`}
              >
                ■ PHASE EXECUTION MATRIX
              </div>
              <h2 className="text-xl md:text-2xl font-black font-condensed uppercase tracking-tight flex items-center">
                <span
                  className={`inline-block w-2.5 h-4 rounded-r-md mr-2 ${
                    isDark ? 'bg-white' : 'bg-black'
                  }`}
                />
                ACTIVE PLANS & STATUS BREAKDOWN
              </h2>
            </div>

            {/* Filter Input */}
            <div className="flex items-center space-x-2">
              <div className="relative">
                <input
                  type="text"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="FILTER NODES..."
                  className={`border text-xs font-mono-tech px-2.5 py-1.5 rounded focus:outline-none uppercase w-44 font-bold ${
                    isDark
                      ? 'bg-[#1a1d26] border-neutral-700 text-white placeholder-gray-400 focus:border-white'
                      : 'bg-neutral-100 border-neutral-400 text-black placeholder-neutral-500 focus:border-black'
                  }`}
                />
                <span
                  className={`absolute right-2 top-1.5 font-mono-tech text-xs font-bold ${
                    isDark ? 'text-gray-400' : 'text-neutral-600'
                  }`}
                >
                  ⌕
                </span>
              </div>
            </div>
          </div>

          {/* Table Columns Headers */}
          <div className="grid grid-cols-12 gap-2 mb-2 font-condensed font-extrabold text-sm text-white flex-shrink-0">
            <div className={`col-span-2 sm:col-span-1 wo-cut-box py-1.5 px-2.5 flex items-center space-x-1 ${isDark ? 'bg-black border border-neutral-700' : 'bg-black'}`}>
              <span className="text-xs">▶</span>
              <span>INDEX</span>
            </div>
            <div className={`col-span-3 sm:col-span-2 wo-cut-box py-1.5 px-2.5 flex items-center space-x-1 ${isDark ? 'bg-black border border-neutral-700' : 'bg-black'}`}>
              <span className="text-xs">▶</span>
              <span>WAVE</span>
            </div>
            <div className={`col-span-4 sm:col-span-4 wo-cut-box py-1.5 px-2.5 flex items-center space-x-1 ${isDark ? 'bg-black border border-neutral-700' : 'bg-black'}`}>
              <span className="text-xs">▶</span>
              <span>PLAN ID</span>
            </div>
            <div className={`hidden sm:flex col-span-3 wo-cut-box py-1.5 px-2.5 items-center space-x-1 ${isDark ? 'bg-black border border-neutral-700' : 'bg-black'}`}>
              <span className="text-xs">▶</span>
              <span>OBJECTIVE & REQUIREMENTS</span>
            </div>
            <div className={`col-span-3 sm:col-span-2 wo-cut-box py-1.5 px-2.5 flex items-center justify-end space-x-1 ${isDark ? 'bg-black border border-neutral-700' : 'bg-black'}`}>
              <span className="text-xs">▶</span>
              <span>STATUS</span>
            </div>
          </div>

          {/* Table Rows Container */}
          <div className="space-y-1.5 font-condensed text-base font-bold overflow-y-auto flex-1 pr-1">
            {filteredPlans.length === 0 ? (
              <div className="text-center py-12 font-mono-tech text-gray-400 text-sm">
                NO TELEMETRY NODES LOCATED
              </div>
            ) : (
              filteredPlans.map((plan, idx) => {
                const status = simulatedPlanStatuses[plan.id] || plan.status;
                const isSelected = selectedPlanId === plan.id;
                const pos = String(idx + 1).padStart(2, '0');

                return (
                  <div
                    key={plan.id}
                    onClick={() => handleRowClick(plan)}
                    className={`grid grid-cols-12 gap-2 p-2 rounded items-center cursor-pointer transition-all border ${
                      isSelected
                        ? isDark
                          ? 'bg-[#1a1d26] border-[#ff001e] shadow-sm'
                          : 'bg-neutral-100 border-[#ff001e] shadow-sm'
                        : isDark
                          ? 'bg-[#1a1d26] hover:bg-[#232733] border-neutral-800'
                          : 'bg-[#eceff2] hover:bg-neutral-200 border-transparent'
                    }`}
                  >
                    <div
                      className={`col-span-2 sm:col-span-1 flex items-center space-x-1 font-mono-tech ${
                        isDark ? 'text-white' : 'text-black'
                      }`}
                    >
                      <span className="text-xs font-black">{pos}</span>
                    </div>
                    <div
                      className={`col-span-3 sm:col-span-2 text-xs font-mono-tech ${
                        isDark ? 'text-gray-300' : 'text-gray-600'
                      }`}
                    >
                      WAVE {plan.wave || 1}
                    </div>
                    <div className="col-span-4 sm:col-span-4 flex items-center space-x-2 truncate">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          status === 'completed'
                            ? 'bg-emerald-500'
                            : status === 'in-progress'
                            ? 'bg-[#ff001e] animate-pulse'
                            : 'bg-gray-400'
                        }`}
                      />
                      <span
                        className={`font-extrabold truncate ${
                          isDark ? 'text-white' : 'text-black'
                        }`}
                      >
                        {plan.id}
                      </span>
                    </div>
                    <div
                      className={`hidden sm:block col-span-3 text-sm truncate ${
                        isDark ? 'text-gray-200' : 'text-gray-700'
                      }`}
                    >
                      {plan.objective || plan.id}
                    </div>
                    <div className="col-span-3 sm:col-span-2 flex items-center justify-end">
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-mono-tech uppercase font-bold ${
                          status === 'completed'
                            ? isDark
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-500'
                              : 'bg-emerald-100 text-emerald-800'
                            : status === 'in-progress'
                            ? isDark
                              ? 'bg-red-950 text-[#ff001e] border border-red-500'
                              : 'bg-red-100 text-[#ff001e]'
                            : isDark
                              ? 'bg-neutral-800 text-gray-300'
                              : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {status}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Table Footnote */}
          <div
            className={`mt-3 pt-2 border-t flex flex-wrap items-center justify-between text-xs font-mono-tech font-semibold flex-shrink-0 ${
              isDark
                ? 'border-neutral-700 text-gray-300'
                : 'border-neutral-300 text-neutral-800'
            }`}
          >
            <span>SHOWING {filteredPlans.length} PLANS IN PHASE {activePhase?.number || 1}</span>
            <span>SELECT PLAN ROW TO INSPECT DETAILS IN RIGHT HUD</span>
          </div>
        </div>
      </div>
      ) : (
        /* Specialized View Port with Wipeout High-Contrast HUD Brackets */
        <div
          className={`border-2 p-2 relative shadow-sm flex-1 flex flex-col min-h-[640px] h-[680px] overflow-hidden hud-brackets ${
            isDark
              ? 'bg-[#12141a] border-white text-white'
              : 'bg-white border-black text-black'
          }`}
        >
          <HudBrackets bracketSize={12} bracketWidth={3} />
          <div className="w-full h-full flex-1 flex flex-col overflow-hidden relative min-h-0">
            {viewMode === 'graph' && activePhase && (
              <div className="w-full h-full flex-1 relative min-h-[600px]">
                <GraphCanvas
                  phase={activePhase}
                  onNodeSelect={(p) => {
                    if (onSelectPlan) onSelectPlan(p.id);
                    const path = getPlanDocumentPath(p.phase, p.id);
                    openDocument(path);
                  }}
                />
              </div>
            )}
            {viewMode === '3d' && (
              <div className="w-full h-[600px] relative overflow-hidden">
                <SpatialUniverseView className="w-full h-full relative rounded-none overflow-hidden border-2 border-black bg-slate-950" />
              </div>
            )}
            {viewMode === 'macro' && (
              <div className="w-full h-full flex-1 relative min-h-[600px]">
                <MacroGraphCanvas className="w-full h-full min-h-[600px]" />
              </div>
            )}
            {viewMode === 'kanban' && <KanbanBoard className="h-full min-h-[600px]" />}
            {viewMode === 'gantt' && activePhase && (
              <GanttChart
                phase={activePhase}
                onSelectPlan={(planId) => {
                  if (onSelectPlan) onSelectPlan(planId);
                  const path = getPlanDocumentPath(activePhase.slug, planId);
                  openDocument(path);
                }}
              />
            )}
            {viewMode === 'workload' && <WorkloadMatrix plans={plans} className="h-full min-h-[600px]" />}
            {viewMode === 'tree' && <ProjectTreeView />}
            {viewMode === 'list' && <ProjectListView />}
          </div>
        </div>
      )}
    </section>
  );
};
