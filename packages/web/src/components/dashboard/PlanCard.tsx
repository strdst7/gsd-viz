import React from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { FileText, CheckCircle2, Clock, CircleDot, ArrowRight } from 'lucide-react';
import type { Plan, Task } from '@gsd-viz/shared';
import { getPlanDocumentPath } from '../../utils/plan-path.ts';

export interface PlanCardProps {
  plan: Plan;
}

export const PlanCard: React.FC<PlanCardProps> = ({ plan }) => {
  const openDocument = useProjectStore((s) => s.openDocument);

  const completedTasks = plan.tasks.filter((t) => t.status === 'completed').length;
  const totalTasks = plan.tasks.length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-emerald-400 bg-emerald-950/40 border-emerald-800/40';
      case 'in-progress':
        return 'text-[var(--accent-primary)] bg-[var(--accent-primary)]/10 border-[var(--accent-primary)]/40';
      default:
        return 'text-[var(--text-muted)] bg-[var(--bg-muted)] border-[var(--border-subtle)]';
    }
  };

  const getTaskIcon = (task: Task) => {
    if (task.status === 'completed') {
      return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />;
    }
    if (task.status === 'in-progress') {
      return <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0 animate-pulse" />;
    }
    return <CircleDot className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />;
  };

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col justify-between hover:border-[var(--accent-primary)] transition-all shadow-sm text-[var(--text-primary)]">
      <div className="space-y-3">
        {/* Header: Plan Number, Wave, Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="font-mono text-sm font-bold px-2 py-0.5 rounded bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
              Plan {plan.plan}
            </span>
            <span className="text-xs font-mono text-[var(--text-muted)] bg-[var(--bg-muted)]/60 px-2 py-0.5 rounded border border-[var(--border-subtle)]">
              Wave {plan.wave}
            </span>
          </div>
          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${getStatusColor(plan.status)}`}>
            {plan.status}
          </span>
        </div>

        {/* Objective */}
        {plan.objective && (
          <p className="text-xs text-[var(--text-primary)]/90 line-clamp-2 leading-relaxed">
            {plan.objective}
          </p>
        )}

        {/* Requirements Tagging */}
        {plan.requirements && plan.requirements.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {plan.requirements.map((req) => (
              <button
                key={req}
                type="button"
                title={`Inspect requirement ${req} in REQUIREMENTS.md`}
                onClick={(e) => {
                  e.stopPropagation();
                  openDocument('.planning/REQUIREMENTS.md');
                }}
                className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-muted)] text-[var(--accent-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
              >
                {req}
              </button>
            ))}
          </div>
        )}

        {/* Task Checklist preview */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] font-mono">
            <span>Tasks</span>
            <span>{completedTasks}/{totalTasks} ({progressPercent}%)</span>
          </div>

          <div className="w-full bg-[var(--bg-muted)] rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-[var(--accent-primary)] h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="space-y-1 pt-1 max-h-36 overflow-y-auto">
            {plan.tasks.map((task, idx) => (
              <div
                key={idx}
                onClick={() => {
                  if (task.files && task.files.length > 0) {
                    openDocument(task.files[0]);
                  } else {
                    const pathGuess = getPlanDocumentPath(plan.phase, plan.id);
                    openDocument(pathGuess);
                  }
                }}
                className="flex items-start space-x-2 text-xs text-[var(--text-primary)]/90 bg-[var(--bg-muted)]/50 p-1.5 rounded border border-[var(--border-subtle)]/60 hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
                title={task.files && task.files.length > 0 ? `Inspect ${task.files.join(', ')}` : 'Inspect Plan Spec'}
              >
                {getTaskIcon(task)}
                <div className="flex-1 truncate">
                  <span className="truncate block font-medium">{task.name}</span>
                </div>
                <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0 uppercase">
                  {task.type}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer action */}
      <div className="pt-4 border-t border-[var(--border-subtle)] mt-3 flex items-center justify-between">
        <span className="text-[11px] text-[var(--text-muted)] font-mono truncate max-w-[150px]">
          {plan.files_modified?.length || 0} files modified
        </span>

        <button
          type="button"
          onClick={() => {
            const pathGuess = getPlanDocumentPath(plan.phase, plan.id);
            openDocument(pathGuess);
          }}
          className="inline-flex items-center gap-1.5 text-xs text-[var(--accent-primary)] hover:underline transition-colors font-medium cursor-pointer"
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Inspect Spec</span>
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};
