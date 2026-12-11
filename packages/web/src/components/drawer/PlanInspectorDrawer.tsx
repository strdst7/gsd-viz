import React from 'react';
import type { Plan } from '@gsd-viz/shared';
import { useProjectStore } from '../../store/project-store.ts';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import { DashedProgressBar } from '../wipeout/DashedProgressBar.tsx';
import { getPlanDocumentPath } from '../../utils/plan-path.ts';
import { HarnessBadge } from '../provenance/HarnessBadge.tsx';
import { ChamferCard, HudFrame } from '../ui/morph/index.ts';
import { X, FileText, CheckCircle2, Clock, Cpu } from 'lucide-react';

export interface PlanInspectorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPlanId?: string | null;
  className?: string;
}

export const PlanInspectorDrawer: React.FC<PlanInspectorDrawerProps> = ({
  isOpen,
  onClose,
  selectedPlanId: propSelectedPlanId,
  className = '',
}) => {
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const selectedMilestoneId = useProjectStore((s) => s.selectedMilestoneId);
  const openDocument = useProjectStore((s) => s.openDocument);
  const simulatedPlanStatuses = useProjectStore((s) => s.simulatedPlanStatuses);

  // Active phase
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

  const plans = activePhase?.plans || [];

  // Active plan
  const activePlan: Plan | null = React.useMemo(() => {
    if (propSelectedPlanId) {
      const match = plans.find(
        (p) =>
          p.id === propSelectedPlanId ||
          p.objective === propSelectedPlanId ||
          p.id.replace(/-PLAN$/, '') === propSelectedPlanId.replace(/-PLAN$/, '')
      );
      if (match) return match;
    }
    return plans[0] || null;
  }, [plans, propSelectedPlanId]);

  if (!isOpen) return null;

  const effectiveStatus = activePlan
    ? simulatedPlanStatuses[activePlan.id] || activePlan.status
    : 'planned';

  const taskCount = activePlan?.tasks?.length || 0;
  const completedTasks = activePlan?.tasks?.filter((t) => t.status === 'completed').length || 0;
  const taskCompletionPct = taskCount > 0 ? Math.round((completedTasks / taskCount) * 100) : 0;
  const waveNum = activePlan?.wave || 1;

  const handleOpenDoc = () => {
    if (activePhase && activePlan) {
      const docPath = getPlanDocumentPath(activePhase.slug, activePlan.id);
      playTelemetrySound('click');
      openDocument(docPath);
    }
  };

  return (
    <aside
      aria-label="Plan Telemetry HUD Inspector"
      className={`fixed sm:absolute right-0 top-0 bottom-0 z-50 w-full sm:w-96 shadow-2xl flex flex-col transition-all duration-200 border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] ${className}`}
    >
      {/* Drawer Header with HudFrame brackets */}
      <HudFrame
        variant="corner-brackets"
        showTicks={false}
        className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/50"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Cpu className="h-4 w-4 text-[var(--accent-primary)]" />
            <span className="font-bold text-xs uppercase tracking-wider font-mono">
              VESSEL // TELEMETRY HUD
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              playTelemetrySound('click');
              onClose();
            }}
            style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
            className="p-1 hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close Inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </HudFrame>

      {/* Drawer Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {!activePlan ? (
          <div className="py-12 text-center text-sm text-[var(--text-muted)]">
            No plan selected for telemetry inspection.
          </div>
        ) : (
          <>
            {/* Plan Title & Phase Stamp */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)]">
                <span>Phase {activePhase ? String(activePhase.number).padStart(2, '0') : '--'}</span>
                <div className="flex items-center space-x-1.5">
                  <HarnessBadge harness="antigravity" className="py-0 text-[9px]" />
                  <span>Wave {waveNum}</span>
                </div>
              </div>
              <h3 className="font-bold text-base leading-tight">
                {activePlan.objective || activePlan.id}
              </h3>
              <div className="text-xs font-mono text-[var(--text-muted)]">{activePlan.id}</div>
            </div>

            {/* Status & Health Gauge adopting ChamferCard */}
            <ChamferCard
              cutSize={8}
              corner="bottom-right"
              className="p-3 space-y-2 border-[var(--border-subtle)] bg-[var(--bg-muted)]/40"
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[var(--text-muted)] uppercase">Status</span>
                <span
                  style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                  className={`font-bold uppercase px-2 py-0.5 text-[10px] ${
                    effectiveStatus === 'completed'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : effectiveStatus === 'in-progress'
                      ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 animate-pulse'
                      : 'bg-slate-500/20 text-slate-400 border border-slate-500/30'
                  }`}
                >
                  {effectiveStatus}
                </span>
              </div>

              {/* Progress Readout */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[var(--text-muted)]">Task Execution</span>
                  <span className="font-bold">{taskCompletionPct}%</span>
                </div>
                <DashedProgressBar percentage={taskCompletionPct} height={8} />
                <div className="text-[11px] font-mono text-right text-[var(--text-muted)]">
                  {completedTasks} / {taskCount} tasks resolved
                </div>
              </div>
            </ChamferCard>

            {/* Task Checklist */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-muted)]">
                Task Breakdown
              </span>
              <div className="space-y-1.5">
                {activePlan.tasks && activePlan.tasks.length > 0 ? (
                  activePlan.tasks.map((task, idx) => {
                    const isDone = task.status === 'completed';
                    return (
                      <div
                        key={task.id || idx}
                        style={{ borderRadius: 'var(--theme-corner-radius, 0.375rem)' }}
                        className="p-2 border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs flex items-start space-x-2"
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{task.name || task.id}</p>
                          {task.action && (
                            <p className="text-[11px] text-[var(--text-muted)] line-clamp-2">
                              {task.action}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-xs text-[var(--text-muted)] italic">No discrete tasks logged.</div>
                )}
              </div>
            </div>

            {/* Action Bar */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleOpenDoc}
                style={{
                  borderRadius: 'var(--theme-corner-radius, 0.5rem)',
                  clipPath: 'var(--theme-clip-cut, none)',
                }}
                className="w-full py-2 px-3 border border-[var(--border-subtle)] bg-[var(--accent-primary)] text-[var(--bg-canvas)] hover:opacity-90 font-medium text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-sm"
              >
                <FileText className="h-4 w-4" />
                <span>View Full Markdown Plan</span>
              </button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
