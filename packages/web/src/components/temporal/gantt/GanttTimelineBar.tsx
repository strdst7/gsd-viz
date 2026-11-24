import React from 'react';
import { FileText, Zap, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import type { CPMNode } from '../cpm.ts';
import { useProjectStore } from '../../../store/project-store.ts';
import { getPlanDocumentPath } from '../../../utils/plan-path.ts';

export interface GanttTimelineBarProps {
  node: CPMNode;
  unitWidth: number; // width in pixels per duration/time unit
  phaseSlug?: string;
  onSelect?: (planId: string) => void;
  isSelected?: boolean;
}

export const GanttTimelineBar: React.FC<GanttTimelineBarProps> = ({
  node,
  unitWidth,
  phaseSlug,
  onSelect,
  isSelected = false,
}) => {
  const openDocument = useProjectStore((s) => s.openDocument);
  const activeAlerts = useProjectStore((s) => s.activeAlerts);
  const { plan, es, duration, slack, isCritical } = node;

  const completedTasks = plan.tasks?.filter((t) => t.status === 'completed').length || 0;
  const totalTasks = plan.tasks?.length || 0;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Check if plan matches any active alert
  const matchingAlert = React.useMemo(() => {
    const planId = plan.id;
    const planCode = String(plan.plan);
    return activeAlerts.find((a) =>
      a.affectedNodes.some((n) => n === planId || n === planCode || n.endsWith(`-${planCode}`))
    );
  }, [activeAlerts, plan.id, plan.plan]);

  const hasCriticalAlert = matchingAlert?.severity === 'critical';
  const hasWarningAlert = matchingAlert?.severity === 'warning';

  const left = es * unitWidth;
  const width = Math.max(160, duration * unitWidth);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-3 w-3 text-emerald-400" />;
      case 'in-progress':
        return <Clock className="h-3 w-3 text-cyan-400 animate-spin" />;
      case 'blocked':
        return <AlertCircle className="h-3 w-3 text-rose-400" />;
      default:
        return <Clock className="h-3 w-3 text-slate-400" />;
    }
  };

  const handleOpenSpec = (e: React.MouseEvent) => {
    e.stopPropagation();
    const slug = phaseSlug || plan.phase;
    const path = getPlanDocumentPath(slug, plan.id);
    openDocument(path);
  };

  return (
    <div
      onClick={() => onSelect?.(plan.id)}
      style={{
        left: `${left}px`,
        width: `${width}px`,
      }}
      className={`absolute h-14 rounded-lg border px-3 py-1.5 transition-all cursor-pointer flex flex-col justify-between select-none shadow-md ${
        hasCriticalAlert
          ? 'border-rose-500 ring-2 ring-rose-500/70 bg-rose-950/40 text-rose-200 animate-pulse'
          : hasWarningAlert
          ? 'border-amber-500 ring-1 ring-amber-500/60 bg-amber-950/30 text-amber-200'
          : isCritical
          ? 'border-rose-500/80 bg-rose-950/30 text-rose-200 shadow-rose-950/50 hover:bg-rose-950/50'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
      } ${
        isSelected
          ? 'ring-2 ring-[var(--accent-primary)] shadow-md'
          : ''
      } ${
        isCritical && plan.status === 'in-progress' ? 'animate-pulse' : ''
      }`}
    >
      {/* Top row: Plan ID, Wave, Critical Path Badge, Status */}
      <div className="flex items-center justify-between gap-1 overflow-hidden">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`font-mono text-xs font-bold px-1.5 py-0.2 rounded border ${
              isCritical
                ? 'bg-rose-900/50 text-rose-200 border-rose-700/60'
                : 'bg-[var(--bg-muted)] text-[var(--text-primary)] border-[var(--border-subtle)]'
            }`}
          >
            {plan.id}
          </span>
          <span className="text-[10px] font-mono text-[var(--text-muted)] hidden sm:inline">
            W{plan.wave}
          </span>
          {isCritical && (
            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold uppercase tracking-wider px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
              <Zap className="h-2.5 w-2.5 text-amber-400" />
              CP
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {getStatusIcon(plan.status)}
          <button
            type="button"
            onClick={handleOpenSpec}
            title="Open Plan Spec"
            className="text-[var(--text-muted)] hover:text-[var(--accent-primary)] p-0.5 rounded transition-colors"
          >
            <FileText className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Bottom row: Progress Bar + Metric detail */}
      <div className="space-y-0.5">
        <div className="flex items-center justify-between text-[9px] font-mono opacity-80 text-[var(--text-muted)]">
          <span className="truncate max-w-[100px]">
            {plan.objective ? plan.objective.slice(0, 30) + '...' : `Tasks: ${completedTasks}/${totalTasks}`}
          </span>
          <span>
            {slack === 0 ? 'Slack: 0' : `Slack: +${slack}`}
          </span>
        </div>

        <div className="w-full bg-[var(--bg-muted)] rounded-full h-1 overflow-hidden">
          <div
            className={`h-1 rounded-full transition-all duration-300 ${
              isCritical
                ? 'bg-gradient-to-r from-amber-400 to-rose-500'
                : plan.status === 'completed'
                ? 'bg-emerald-400'
                : 'bg-[var(--accent-primary)]'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
};
