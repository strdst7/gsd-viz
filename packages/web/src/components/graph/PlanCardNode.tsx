import React from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  FileText,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';
import { useProjectStore, useActiveDiff } from '../../store/project-store.ts';
import type { PlanNodeType } from './graph-types.ts';
import { getPlanDocumentPath } from '../../utils/plan-path.ts';
import { getPlanDiffStatus, getPlanDiffDelta } from './diff/diff-types.ts';
import { DiffBadge, getDiffHaloStyle } from './diff/DiffDecoratorLayer.tsx';

export const PlanCardNode: React.FC<NodeProps<PlanNodeType>> = ({ data, selected }) => {
  const { plan, onSelect } = data;
  const openDocument = useProjectStore((s) => s.openDocument);
  const activeAlerts = useProjectStore((s) => s.activeAlerts);
  const commentsByEntity = useProjectStore((s) => s.commentsByEntity);
  const toggleCollabPanel = useProjectStore((s) => s.toggleCollabPanel);
  const activeDiff = useActiveDiff();

  // Read visual diff delta and status (Phase 45 / TIME-05, D-02)
  const diffStatus = getPlanDiffStatus(plan.id, activeDiff);
  const diffDelta = getPlanDiffDelta(plan.id, activeDiff);
  const isRemoved = diffStatus === 'removed';
  const isAdded = diffStatus === 'added';
  const isModified = diffStatus === 'modified';
  const diffHaloStyle = getDiffHaloStyle(diffStatus);

  // Read comment count for plan or doc
  const planPath = getPlanDocumentPath(plan.phase, plan.id);
  const planComments =
    (commentsByEntity[`plan:${plan.id}`] || []).length +
    (commentsByEntity[`doc:${planPath}`] || []).length;

  const completedTasks = plan.tasks?.filter((t) => t.status === 'completed').length || 0;
  const totalTasks = plan.tasks?.length || 0;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Check if plan matches any active alert
  const matchingAlerts = React.useMemo(() => {
    const planId = plan.id;
    const planCode = String(plan.plan);
    return activeAlerts.filter((a) =>
      a.affectedNodes.some((n) => n === planId || n === planCode || n.endsWith(`-${planCode}`))
    );
  }, [activeAlerts, plan.id, plan.plan]);

  const hasCriticalAlert = matchingAlerts.some((a) => a.severity === 'critical');
  const hasWarningAlert = matchingAlerts.some((a) => a.severity === 'warning');
  const activeAlert = matchingAlerts[0];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-emerald-400 bg-emerald-950/60 border-emerald-800/60';
      case 'in-progress':
        return 'text-[var(--accent-primary)] bg-[var(--accent-primary)]/10 border-[var(--accent-primary)]/40';
      case 'blocked':
        return 'text-rose-400 bg-rose-950/60 border-rose-800/60';
      default:
        return 'text-[var(--text-muted)] bg-[var(--bg-muted)] border-[var(--border-subtle)]';
    }
  };

  const isSelected = selected || data.isSelected;
  const isInProgress = plan.status === 'in-progress';

  // Compute base border styling with alert indicators
  const alertRingStyle = hasCriticalAlert
    ? 'ring-2 ring-rose-500/70 border-rose-500/80 shadow-rose-950/50 animate-pulse bg-[var(--bg-surface)] text-[var(--text-primary)]'
    : hasWarningAlert
    ? 'ring-2 ring-amber-500/70 border-amber-500/80 shadow-amber-950/50 bg-[var(--bg-surface)] text-[var(--text-primary)]'
    : isSelected
    ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-glow)] shadow-md bg-[var(--bg-surface)] text-[var(--text-primary)]'
    : isInProgress
    ? 'border-[var(--accent-primary)]/80 shadow-sm animate-pulse bg-[var(--bg-surface)] text-[var(--text-primary)]'
    : 'border-[var(--border-subtle)] hover:border-[var(--accent-primary)] bg-[var(--bg-surface)] text-[var(--text-primary)]';

  return (
    <div
      data-testid={`plan-card-node-${plan.id}`}
      data-diff-status={diffStatus}
      onClick={isRemoved ? undefined : () => onSelect?.(plan)}
      className={`relative w-72 p-3.5 shadow-lg transition-all text-left font-sans backdrop-blur-md border ${
        isRemoved
          ? 'opacity-45 filter grayscale cursor-not-allowed border-dashed border-rose-500/70 bg-[var(--bg-muted)]/40 text-[var(--text-muted)]'
          : isAdded
          ? 'border-emerald-500 animate-pulse bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer'
          : isModified
          ? 'border-amber-500 bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer'
          : `${alertRingStyle} cursor-pointer`
      }`}
      style={{
        borderRadius: 'var(--theme-corner-radius, 0.25rem)',
        clipPath: 'var(--theme-clip-cut, none)',
        ...(diffStatus !== 'unchanged' ? diffHaloStyle : {}),
      }}
    >
      {/* Diff Badge Indicator in top right */}
      {diffStatus !== 'unchanged' && (
        <div className="absolute -top-2.5 -right-2.5 z-20 pointer-events-none">
          <DiffBadge status={diffStatus} delta={diffDelta} />
        </div>
      )}

      {/* Alert Indicator Badge overlay */}
      {activeAlert && (
        <div
          title={`${activeAlert.title}: ${activeAlert.message}`}
          style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
          className={`absolute -top-2.5 ${
            diffStatus !== 'unchanged' ? '-left-2.5' : '-right-2.5'
          } z-10 flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono font-bold shadow-md border ${
            hasCriticalAlert
              ? 'bg-rose-900 text-rose-100 border-rose-600 animate-bounce'
              : 'bg-amber-900 text-amber-100 border-amber-600'
          }`}
        >
          {hasCriticalAlert ? (
            <AlertCircle className="h-3 w-3 text-rose-400" />
          ) : (
            <AlertTriangle className="h-3 w-3 text-amber-400" />
          )}
          <span>{hasCriticalAlert ? 'ALERT' : 'WARN'}</span>
        </div>
      )}

      {/* Top Handle (TB target) */}
      <Handle
        type="target"
        position={Position.Top}
        id="target-top"
        className="!w-3 !h-3 !bg-[var(--bg-muted)] !border-2 !border-[var(--accent-primary)] -top-1.5"
      />
      {/* Left Handle (LR target) */}
      <Handle
        type="target"
        position={Position.Left}
        id="target-left"
        className="!w-3 !h-3 !bg-[var(--bg-muted)] !border-2 !border-[var(--accent-primary)] -left-1.5"
      />

      <div className="space-y-2.5">
        {/* Header: Plan ID, Wave, Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-1.5">
            <span
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className="font-mono text-xs font-bold px-2 py-0.5 bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              Plan {plan.plan}
            </span>
            <span
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className="text-[10px] font-mono px-1.5 py-0.5 text-[var(--text-muted)] bg-[var(--bg-muted)]/70"
            >
              Wave {plan.wave}
            </span>
          </div>
          <span
            style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
            className={`text-[10px] font-medium px-2 py-0.5 border ${getStatusColor(
              plan.status
            )}`}
          >
            {plan.status}
          </span>
        </div>

        {/* Objective excerpt (Safely escaped standard React text) */}
        {plan.objective && (
          <p className="text-xs line-clamp-2 leading-relaxed text-[var(--text-primary)]/90 font-sans">
            {plan.objective}
          </p>
        )}

        {/* Requirements Tagging */}
        {plan.requirements && plan.requirements.length > 0 && (
          <div className="flex flex-wrap gap-1 items-center">
            <ShieldCheck className="h-3 w-3 shrink-0 mr-0.5 text-[var(--accent-primary)]" />
            {plan.requirements.map((req) => (
              <button
                key={req}
                type="button"
                title={`Inspect requirement ${req} in REQUIREMENTS.md`}
                onClick={(e) => {
                  e.stopPropagation();
                  openDocument('.planning/REQUIREMENTS.md');
                }}
                style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                className="text-[9px] font-mono px-1 py-0.2 border cursor-pointer transition-colors bg-[var(--bg-muted)] text-[var(--accent-primary)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)]"
              >
                {req}
              </button>
            ))}
          </div>
        )}

        {/* Task Progress Bar */}
        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
            <span>Progress</span>
            <span>
              {completedTasks}/{totalTasks} ({progressPercent}%)
            </span>
          </div>
          <div
            style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
            className="w-full overflow-hidden bg-[var(--bg-muted)] h-1.5"
          >
            <div
              style={{
                width: `${progressPercent}%`,
                borderRadius: 'var(--theme-corner-radius, 0.25rem)',
              }}
              className={`h-full transition-all duration-300 ${
                plan.status === 'completed'
                  ? 'bg-emerald-400'
                  : 'bg-[var(--accent-primary)]'
              }`}
            />
          </div>
        </div>

        {/* Footer inspect link & comment counter */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              {plan.files_modified?.length || 0} files
            </span>
            {planComments > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openDocument(planPath);
                  toggleCollabPanel(true);
                }}
                title={`${planComments} comments on this plan`}
                style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.2 cursor-pointer transition-colors text-[var(--accent-primary)] bg-[var(--bg-muted)] hover:bg-[var(--accent-primary)]/20 border border-[var(--border-subtle)]"
              >
                <MessageSquare className="h-2.5 w-2.5" />
                <span>{planComments}</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openDocument(planPath);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer transition-colors text-[var(--accent-primary)] hover:underline"
          >
            <FileText className="h-3 w-3" />
            <span>Spec</span>
            <ArrowRight className="h-2.5 w-2.5" />
          </button>
        </div>
      </div>

      {/* Bottom Handle (TB source) */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="source-bottom"
        className="!w-3 !h-3 !bg-[var(--bg-muted)] !border-2 !border-[var(--accent-primary)] -bottom-1.5"
      />
      {/* Right Handle (LR source) */}
      <Handle
        type="source"
        position={Position.Right}
        id="source-right"
        className="!w-3 !h-3 !bg-[var(--bg-muted)] !border-2 !border-[var(--accent-primary)] -right-1.5"
      />
    </div>
  );
};
