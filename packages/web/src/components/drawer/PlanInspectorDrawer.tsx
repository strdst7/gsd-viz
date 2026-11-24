import React from 'react';
import type { Plan } from '@gsd-viz/shared';
import { useProjectStore } from '../../store/project-store.ts';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import { WipeoutCutBox } from '../wipeout/WipeoutCutBox.tsx';
import { HudBrackets } from '../wipeout/HudBrackets.tsx';
import { TechBorderCorners } from '../wipeout/TechBorderCorners.tsx';
import { DottedMeter } from '../wipeout/DottedMeter.tsx';
import { DashedProgressBar } from '../wipeout/DashedProgressBar.tsx';
import { getPlanDocumentPath } from '../../utils/plan-path.ts';
import { X, FileText, CheckCircle2, Clock, AlertTriangle, ShieldCheck, Cpu } from 'lucide-react';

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
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isGeometric =
    activeTheme === 'wipeout' ||
    activeTheme === 'wipeout_light' ||
    activeTheme === 'wipeout_dark';
  const isDark =
    activeTheme === 'wipeout_dark' ||
    activeTheme === 'obsidian' ||
    activeTheme === 'cyberpunk' ||
    activeTheme === 'blueprint' ||
    activeTheme === 'terminal';

  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const openDocument = useProjectStore((s) => s.openDocument);
  const simulatedPlanStatuses = useProjectStore((s) => s.simulatedPlanStatuses);

  // Active phase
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
      className={`fixed sm:absolute right-0 top-0 bottom-0 z-50 w-full sm:w-96 shadow-2xl flex flex-col transition-all duration-200 border-l ${
        isGeometric
          ? activeTheme === 'wipeout_dark'
            ? 'bg-[#0b0c10] border-white text-white font-sans'
            : 'bg-white border-black text-black font-sans'
          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)]'
      } ${className}`}
    >
      {/* Drawer Header */}
      <div
        className={`px-4 py-3 flex items-center justify-between border-b ${
          isGeometric
            ? activeTheme === 'wipeout_dark'
              ? 'border-white/20 bg-[#12141a]'
              : 'border-black/20 bg-gray-50'
            : 'border-[var(--border-subtle)] bg-[var(--bg-muted)]/50'
        }`}
      >
        <div className="flex items-center space-x-2">
          <Cpu className="h-4 w-4 text-[var(--accent-primary)] text-blue-500" />
          <span className="font-bold text-xs uppercase tracking-wider font-mono">
            {isGeometric ? 'VESSEL // TELEMETRY HUD' : 'Plan Telemetry Inspector'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            playTelemetrySound('click');
            onClose();
          }}
          className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Close Inspector"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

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
                <span>Wave {waveNum}</span>
              </div>
              <h3 className="font-bold text-base leading-tight">
                {activePlan.objective || activePlan.id}
              </h3>
              <div className="text-xs font-mono text-[var(--text-muted)]">{activePlan.id}</div>
            </div>

            {/* Status & Health Gauge */}
            <div
              className={`p-3 rounded-lg border space-y-2 ${
                isGeometric
                  ? activeTheme === 'wipeout_dark'
                    ? 'border-white/20 bg-black/40'
                    : 'border-black/20 bg-gray-100'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-muted)]/40'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[var(--text-muted)] uppercase">Status</span>
                <span
                  className={`font-bold uppercase px-2 py-0.5 rounded text-[10px] ${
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
                {isGeometric ? (
                  <DashedProgressBar progress={taskCompletionPct} height={8} />
                ) : (
                  <div className="w-full bg-[var(--bg-muted)] rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-[var(--accent-primary)] h-full transition-all duration-300 rounded-full"
                      style={{ width: `${taskCompletionPct}%` }}
                    />
                  </div>
                )}
                <div className="text-[11px] font-mono text-right text-[var(--text-muted)]">
                  {completedTasks} / {taskCount} tasks resolved
                </div>
              </div>
            </div>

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
                        className={`p-2 rounded border text-xs flex items-start space-x-2 ${
                          isGeometric
                            ? activeTheme === 'wipeout_dark'
                              ? 'border-white/10 bg-white/5'
                              : 'border-black/10 bg-black/5'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{task.title || task.id}</p>
                          {task.description && (
                            <p className="text-[11px] text-[var(--text-muted)] line-clamp-2">
                              {task.description}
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
                className="w-full py-2 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--accent-primary)] text-white hover:opacity-90 font-medium text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-sm"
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
