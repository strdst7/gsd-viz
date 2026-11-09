import React, { useState } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { PlanCard } from './PlanCard.tsx';
import { GraphCanvas } from '../graph/GraphCanvas.tsx';
import { KanbanBoard } from '../temporal/kanban/KanbanBoard.tsx';
import { GanttChart } from '../temporal/gantt/GanttChart.tsx';
import { WorkloadMatrix } from '../temporal/workload/WorkloadMatrix.tsx';
import { ProjectTreeView } from '../views/tree/ProjectTreeView.tsx';
import { ProjectListView } from '../views/list/ProjectListView.tsx';
import { MacroGraphCanvas } from '../graph/macro/MacroGraphCanvas.tsx';
import { ViewModeTabs, type ViewMode } from '../layout/ViewModeTabs.tsx';
import { Target, CheckCircle2, ShieldCheck, ListChecks, FileCode } from 'lucide-react';

export const PhaseDashboard: React.FC = () => {
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const openDocument = useProjectStore((s) => s.openDocument);

  const activePhase = React.useMemo(() => {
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

  const [viewMode, setViewMode] = useState<ViewMode>('graph');

  if (!activePhase) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-slate-400">
        <div className="text-center space-y-2">
          <FileCode className="h-10 w-10 mx-auto text-slate-600" />
          <p className="text-sm">No Phase selected or found.</p>
        </div>
      </div>
    );
  }

  const plans = activePhase.plans || [];
  const completedPlans = plans.filter((p) => p.status === 'completed').length;
  const allTasks = plans.flatMap((p) => p.tasks || []);
  const completedTasks = allTasks.filter((t) => t.status === 'completed').length;
  const taskPercent = allTasks.length > 0 ? Math.round((completedTasks / allTasks.length) * 100) : 0;

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {/* Active Phase Header Banner */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4 shadow-md transition-colors duration-150">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-[var(--bg-muted)] text-[var(--accent-primary)] border border-[var(--border-subtle)]">
                Phase {String(activePhase.number).padStart(2, '0')}
              </span>
              <span className="text-xs capitalize font-medium text-[var(--text-muted)] px-2 py-0.5 rounded bg-[var(--bg-muted)]">
                {activePhase.status}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
                {activePhase.name}
              </h2>
              <button
                type="button"
                onClick={() => {
                  const phaseSlug = activePhase.slug || `phase-${activePhase.number}`;
                  openDocument(`.planning/phases/${phaseSlug}/${phaseSlug}-CONTEXT.md`);
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium text-[var(--accent-primary)] bg-[var(--bg-muted)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
              >
                <FileCode className="h-3 w-3" />
                <span>Phase Spec</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center space-x-4">
            <div className="bg-[var(--bg-muted)] border border-[var(--border-subtle)] rounded-xl px-4 py-2 flex flex-col items-center">
              <span className="text-xs text-[var(--text-muted)]">Plans</span>
              <span className="text-lg font-bold text-[var(--text-primary)] font-mono">
                {completedPlans}/{plans.length}
              </span>
            </div>
            <div className="bg-[var(--bg-muted)] border border-[var(--border-subtle)] rounded-xl px-4 py-2 flex flex-col items-center">
              <span className="text-xs text-[var(--text-muted)]">Tasks</span>
              <span className="text-lg font-bold text-[var(--accent-primary)] font-mono">
                {completedTasks}/{allTasks.length}
              </span>
            </div>
            <div className="bg-[var(--bg-muted)] border border-[var(--border-subtle)] rounded-xl px-4 py-2 flex flex-col items-center">
              <span className="text-xs text-[var(--text-muted)]">Progress</span>
              <span className="text-lg font-bold text-emerald-400 font-mono">
                {taskPercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Phase Goal */}
        {activePhase.goal && (
          <div className="flex items-start space-x-2 text-sm text-[var(--text-primary)] bg-[var(--bg-muted)]/60 p-3 rounded-lg border border-[var(--border-subtle)]">
            <Target className="h-4 w-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{activePhase.goal}</p>
          </div>
        )}

        {/* Phase Requirements */}
        {activePhase.requirements && activePhase.requirements.length > 0 && (
          <div className="flex items-center space-x-2 pt-1 flex-wrap gap-y-2">
            <span className="text-xs font-semibold text-[var(--text-muted)] flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Requirements:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {activePhase.requirements.map((req) => (
                <span
                  key={req}
                  className="text-xs font-mono px-2 py-0.5 rounded-md bg-[var(--bg-muted)] text-[var(--accent-primary)] border border-[var(--border-subtle)]"
                >
                  {req}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Overall Task Progress Bar */}
        <div className="space-y-1.5 pt-2">
          <div className="flex justify-between text-xs text-[var(--text-muted)] font-mono">
            <span>Overall Execution Completion</span>
            <span>{taskPercent}%</span>
          </div>
          <div className="w-full bg-[var(--bg-muted)] rounded-full h-2 overflow-hidden border border-[var(--border-subtle)]">
            <div
              className="bg-[var(--accent-primary)] h-2 rounded-full transition-all duration-500 shadow-sm shadow-[var(--accent-glow)]"
              style={{ width: `${taskPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main View Area with Global ViewModeTabs */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-cyan-400" />
              Phase Management View
            </h3>
            <span className="text-xs text-slate-400 font-mono hidden sm:inline">
              {completedPlans} of {plans.length} plans completed
            </span>
          </div>

          {/* Global View Navigation Switcher */}
          <ViewModeTabs activeView={viewMode} onViewChange={setViewMode} />
        </div>

        {plans.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-slate-500 text-sm">
            No plan files discovered for this phase yet.
          </div>
        ) : (
          <div className="transition-all duration-150">
            {viewMode === 'graph' && (
              <div className="h-[520px] w-full rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden relative shadow-inner">
                <GraphCanvas
                  phase={activePhase}
                  onNodeSelect={(plan) => {
                    const pathGuess = `.planning/phases/${plan.phase}/${plan.id}-PLAN.md`;
                    openDocument(pathGuess);
                  }}
                />
              </div>
            )}

            {viewMode === 'macro' && (
              <div className="h-[650px] w-full rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden relative shadow-inner">
                <MacroGraphCanvas />
              </div>
            )}

            {viewMode === 'grid' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {plans.map((plan) => (
                  <PlanCard key={plan.id} plan={plan} />
                ))}
              </div>
            )}

            {viewMode === 'kanban' && (
              <div className="h-[620px] w-full rounded-2xl border border-slate-800 overflow-hidden shadow-inner">
                <KanbanBoard />
              </div>
            )}

            {viewMode === 'gantt' && (
              <div className="h-[620px] w-full rounded-2xl border border-slate-800 overflow-hidden shadow-inner">
                <GanttChart
                  phase={activePhase}
                  onSelectPlan={(planId) => {
                    const path = `.planning/phases/${activePhase.slug}/${planId}-PLAN.md`;
                    openDocument(path);
                  }}
                />
              </div>
            )}

            {viewMode === 'workload' && (
              <div className="min-h-[520px] w-full rounded-2xl border border-slate-800 overflow-hidden shadow-inner">
                <WorkloadMatrix plans={plans} />
              </div>
            )}

            {viewMode === 'tree' && (
              <div className="min-h-[520px] w-full">
                <ProjectTreeView />
              </div>
            )}

            {viewMode === 'list' && (
              <div className="min-h-[520px] w-full">
                <ProjectListView />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Project-wide decisions and blockers overview */}
      {projectSnapshot?.state && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40 space-y-2">
            <h4 className="text-xs uppercase tracking-wider font-semibold text-slate-400 flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
              Recent Decisions
            </h4>
            {projectSnapshot.state.decisions?.length > 0 ? (
              <ul className="space-y-1 text-xs text-slate-300">
                {projectSnapshot.state.decisions.slice(-3).map((d, i) => (
                  <li key={i} className="line-clamp-1 font-mono text-[11px] text-slate-400">
                    • {d}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 italic">No decisions recorded yet.</p>
            )}
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40 space-y-2">
            <h4 className="text-xs uppercase tracking-wider font-semibold text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
              Active Blockers
            </h4>
            {projectSnapshot.state.blockers?.length > 0 ? (
              <ul className="space-y-1 text-xs text-rose-300">
                {projectSnapshot.state.blockers.map((b, i) => (
                  <li key={i} className="line-clamp-1 font-mono text-[11px]">
                    • {b}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-emerald-400/80 flex items-center gap-1">
                ✓ No active blockers
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
