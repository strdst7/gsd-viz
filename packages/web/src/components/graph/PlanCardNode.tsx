import React from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { FileText, ArrowRight, ShieldCheck, AlertTriangle, AlertCircle, MessageSquare } from 'lucide-react';
import { useProjectStore } from '../../store/project-store.ts';
import type { PlanNodeType } from './graph-types.ts';
import { getPlanDocumentPath } from '../../utils/plan-path.ts';

export const PlanCardNode: React.FC<NodeProps<PlanNodeType>> = ({ data, selected }) => {
  const { plan, onSelect } = data;
  const openDocument = useProjectStore((s) => s.openDocument);
  const activeAlerts = useProjectStore((s) => s.activeAlerts);
  const commentsByEntity = useProjectStore((s) => s.commentsByEntity);
  const toggleCollabPanel = useProjectStore((s) => s.toggleCollabPanel);

  // Read comment count for plan or doc
  const planPath = getPlanDocumentPath(plan.phase, plan.id);
  const planComments = (commentsByEntity[`plan:${plan.id}`] || []).length +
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
        return 'text-cyan-400 bg-cyan-950/60 border-cyan-800/60';
      case 'blocked':
        return 'text-rose-400 bg-rose-950/60 border-rose-800/60';
      default:
        return 'text-slate-400 bg-slate-800/60 border-slate-700/60';
    }
  };

  const isSelected = selected || data.isSelected;
  const isInProgress = plan.status === 'in-progress';

  // Compute border styling with alert indicators
  const alertRingStyle = hasCriticalAlert
    ? 'ring-2 ring-rose-500/70 border-rose-500/80 shadow-rose-950/50 animate-pulse'
    : hasWarningAlert
    ? 'ring-2 ring-amber-500/70 border-amber-500/80 shadow-amber-950/50'
    : isSelected
    ? 'border-cyan-400 ring-2 ring-cyan-400/40 shadow-cyan-950/50'
    : isInProgress
    ? 'border-cyan-500/80 shadow-cyan-950/40 animate-pulse'
    : 'border-slate-800 hover:border-slate-700';

  return (
    <div
      onClick={() => onSelect?.(plan)}
      className={`relative w-72 rounded-xl border bg-slate-900/90 backdrop-blur-md p-3.5 shadow-lg transition-all text-left cursor-pointer ${alertRingStyle}`}
    >
      {/* Alert Indicator Badge overlay */}
      {activeAlert && (
        <div
          title={`${activeAlert.title}: ${activeAlert.message}`}
          className={`absolute -top-2.5 -right-2.5 z-10 flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold shadow-md border ${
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
        className="!w-3 !h-3 !bg-slate-700 !border-2 !border-cyan-400 -top-1.5"
      />
      {/* Left Handle (LR target) */}
      <Handle
        type="target"
        position={Position.Left}
        id="target-left"
        className="!w-3 !h-3 !bg-slate-700 !border-2 !border-cyan-400 -left-1.5"
      />

      <div className="space-y-2.5">
        {/* Header: Plan ID, Wave, Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-1.5">
            <span className="font-mono text-xs font-bold text-white px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
              Plan {plan.plan}
            </span>
            <span className="text-[10px] font-mono text-slate-400 bg-slate-800/70 px-1.5 py-0.5 rounded">
              Wave {plan.wave}
            </span>
          </div>
          <span
            className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${getStatusColor(
              plan.status
            )}`}
          >
            {plan.status}
          </span>
        </div>

        {/* Objective excerpt (Safely escaped standard React text) */}
        {plan.objective && (
          <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed font-sans">
            {plan.objective}
          </p>
        )}

        {/* Requirements Tagging */}
        {plan.requirements && plan.requirements.length > 0 && (
          <div className="flex flex-wrap gap-1 items-center">
            <ShieldCheck className="h-3 w-3 text-cyan-400 shrink-0 mr-0.5" />
            {plan.requirements.map((req) => (
              <button
                key={req}
                type="button"
                title={`Inspect requirement ${req} in REQUIREMENTS.md`}
                onClick={(e) => {
                  e.stopPropagation();
                  openDocument('.planning/REQUIREMENTS.md');
                }}
                className="text-[9px] font-mono px-1 py-0.2 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800/40 hover:border-cyan-400 hover:bg-cyan-900/60 cursor-pointer transition-colors"
              >
                {req}
              </button>
            ))}
          </div>
        )}

        {/* Task Progress Bar */}
        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
            <span>Progress</span>
            <span>
              {completedTasks}/{totalTasks} ({progressPercent}%)
            </span>
          </div>
          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-1.5 rounded-full transition-all duration-300 ${
                plan.status === 'completed'
                  ? 'bg-emerald-400'
                  : 'bg-cyan-500'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Footer inspect link & comment counter */}
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-mono text-[10px]">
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
                className="inline-flex items-center gap-1 text-[10px] font-mono text-cyan-400 bg-cyan-950/70 hover:bg-cyan-900/80 border border-cyan-800/60 px-1.5 py-0.2 rounded-full cursor-pointer transition-colors"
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
            className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 transition-colors font-medium cursor-pointer"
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
        className="!w-3 !h-3 !bg-slate-700 !border-2 !border-cyan-400 -bottom-1.5"
      />
      {/* Right Handle (LR source) */}
      <Handle
        type="source"
        position={Position.Right}
        id="source-right"
        className="!w-3 !h-3 !bg-slate-700 !border-2 !border-cyan-400 -right-1.5"
      />
    </div>
  );
};
