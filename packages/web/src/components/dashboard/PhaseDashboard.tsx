import React from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { PlanCard } from './PlanCard.tsx';
import { Target, CheckCircle2, ShieldCheck, ListChecks, FileCode } from 'lucide-react';
import { getPhaseContextDocumentPath } from '../../utils/plan-path.ts';

export const PhaseDashboard: React.FC = () => {
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const openDocument = useProjectStore((s) => s.openDocument);
  const uxMode = useProjectStore((s) => s.uxMode);

  const selectedMilestoneId = useProjectStore((s) => s.selectedMilestoneId);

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

  if (!activePhase) {
    return (
      <div className="h-full w-full flex items-center justify-center p-8 text-slate-400">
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

  const isReadMode = uxMode === 'read';

  return (
    <div className="h-full w-full overflow-y-auto transition-all duration-200 p-6 space-y-6">
      {/* Active Phase Header Banner */}
      <div
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-md transition-all duration-200 p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2">
              <span className={`text-xs font-mono font-semibold px-2 py-0.5 rounded border ${isReadMode ? 'bg-[var(--bg-muted)]/80 text-[var(--text-muted)] border-[var(--border-subtle)]' : 'bg-[var(--bg-muted)] text-[var(--accent-primary)] border-[var(--border-subtle)]'}`}>
                Phase {String(activePhase.number).padStart(2, '0')}
              </span>
              <span className={`text-xs capitalize font-medium px-2 py-0.5 rounded ${isReadMode ? 'text-[var(--text-muted)] bg-[var(--bg-muted)]/60' : 'text-[var(--text-muted)] bg-[var(--bg-muted)]'}`}>
                {activePhase.status}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <h2 className={`font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2 ${isReadMode ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>
                {activePhase.name}
              </h2>
              <button
                type="button"
                onClick={() => {
                  const phaseSlug = activePhase.slug || `phase-${activePhase.number}`;
                  openDocument(getPhaseContextDocumentPath(phaseSlug, activePhase.number));
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-[var(--accent-primary)] bg-[var(--bg-muted)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
              >
                <FileCode className="h-3 w-3" />
                <span>Phase Spec</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics (Tactical bold in Operate, Subdued & Clean in Read) */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            <div className={`border border-[var(--border-subtle)] rounded-xl flex flex-col items-center transition-all ${isReadMode ? 'bg-[var(--bg-muted)]/40 px-3.5 py-1.5' : 'bg-[var(--bg-muted)] px-4 py-2'}`}>
              <span className="text-[11px] text-[var(--text-muted)]">Plans</span>
              <span className={`font-mono text-[var(--text-primary)] ${isReadMode ? 'text-base font-semibold' : 'text-lg font-bold'}`}>
                {completedPlans}/{plans.length}
              </span>
            </div>
            <div className={`border border-[var(--border-subtle)] rounded-xl flex flex-col items-center transition-all ${isReadMode ? 'bg-[var(--bg-muted)]/40 px-3.5 py-1.5' : 'bg-[var(--bg-muted)] px-4 py-2'}`}>
              <span className="text-[11px] text-[var(--text-muted)]">Tasks</span>
              <span className={`font-mono text-[var(--accent-primary)] ${isReadMode ? 'text-base font-semibold' : 'text-lg font-bold'}`}>
                {completedTasks}/{allTasks.length}
              </span>
            </div>
            <div className={`border border-[var(--border-subtle)] rounded-xl flex flex-col items-center transition-all ${isReadMode ? 'bg-[var(--bg-muted)]/40 px-3.5 py-1.5' : 'bg-[var(--bg-muted)] px-4 py-2'}`}>
              <span className="text-[11px] text-[var(--text-muted)]">Progress</span>
              <span className={`font-mono text-emerald-400 ${isReadMode ? 'text-base font-semibold' : 'text-lg font-bold'}`}>
                {taskPercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Phase Goal (Spacious editorial callout in Read mode) */}
        {activePhase.goal && (
          <div
            className={`flex items-start space-x-3 text-[var(--text-primary)] bg-[var(--bg-muted)]/60 rounded-xl border border-[var(--border-subtle)] transition-all ${
              isReadMode ? 'p-4 sm:p-5 text-base leading-relaxed' : 'p-3 text-sm leading-relaxed'
            }`}
          >
            <Target className="h-4 w-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
            <p>{activePhase.goal}</p>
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
                <button
                  key={req}
                  type="button"
                  title={`Inspect requirement ${req} in REQUIREMENTS.md`}
                  onClick={() => openDocument('.planning/REQUIREMENTS.md')}
                  className={`text-xs font-mono px-2 py-0.5 rounded-md border cursor-pointer transition-all hover:scale-105 active:scale-95 ${
                    isReadMode
                      ? 'bg-[var(--bg-muted)]/70 text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-muted)] text-[var(--accent-primary)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-glow)]'
                  }`}
                >
                  {req}
                </button>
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

      {/* Plan Cards Grid Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h3 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-[var(--accent-primary)]" />
              Plan Cards ({plans.length})
            </h3>
            <span className="text-xs text-[var(--text-muted)] font-mono hidden sm:inline">
              {completedPlans} of {plans.length} plans completed
            </span>
          </div>
        </div>

        {plans.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-[var(--text-muted)] text-sm">
            No plan files discovered for this phase yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {plans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} />
            ))}
          </div>
        )}
      </div>

      {/* Project-wide decisions and blockers overview */}
      {projectSnapshot?.state && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[var(--border-subtle)]">
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 space-y-2">
            <h4 className="text-xs uppercase tracking-wider font-semibold text-[var(--text-muted)] flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Recent Decisions
            </h4>
            {projectSnapshot.state.decisions?.length > 0 ? (
              <ul className="space-y-1 text-xs text-[var(--text-primary)]">
                {projectSnapshot.state.decisions.slice(-3).map((d, i) => (
                  <li key={i} className="line-clamp-1 font-mono text-[11px] text-[var(--text-muted)]">
                    • {d}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[var(--text-muted)] italic">No decisions recorded yet.</p>
            )}
          </div>

          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 space-y-2">
            <h4 className="text-xs uppercase tracking-wider font-semibold text-[var(--text-muted)] flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
              Active Blockers
            </h4>
            {projectSnapshot.state.blockers?.length > 0 ? (
              <ul className="space-y-1 text-xs text-rose-400">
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
