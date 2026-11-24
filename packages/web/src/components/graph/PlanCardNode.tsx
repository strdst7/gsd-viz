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

  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout';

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
    if (isWipeout) {
      switch (status) {
        case 'completed':
          return 'text-emerald-800 bg-emerald-100 border-emerald-300 font-bold';
        case 'in-progress':
          return 'text-[#ff001e] bg-red-100 border-red-300 font-bold';
        case 'blocked':
          return 'text-white bg-black border-black font-bold';
        default:
          return 'text-gray-700 bg-gray-200 border-gray-300 font-bold';
      }
    }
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
  const alertRingStyle = isWipeout
    ? isSelected
      ? 'border-[#ff001e] ring-2 ring-[#ff001e]/50 shadow-md bg-white text-black'
      : isInProgress
      ? 'border-[#ff001e] shadow-sm bg-white text-black animate-pulse'
      : 'border-black hover:border-[#ff001e] bg-white text-black'
    : hasCriticalAlert
    ? 'ring-2 ring-rose-500/70 border-rose-500/80 shadow-rose-950/50 animate-pulse bg-slate-900/90 text-white'
    : hasWarningAlert
    ? 'ring-2 ring-amber-500/70 border-amber-500/80 shadow-amber-950/50 bg-slate-900/90 text-white'
    : isSelected
    ? 'border-cyan-400 ring-2 ring-cyan-400/40 shadow-cyan-950/50 bg-slate-900/90 text-white'
    : isInProgress
    ? 'border-cyan-500/80 shadow-cyan-950/40 animate-pulse bg-slate-900/90 text-white'
    : 'border-slate-800 hover:border-slate-700 bg-slate-900/90 text-white';

  return (
    <div
      onClick={() => onSelect?.(plan)}
      className={`relative w-72 p-3.5 shadow-lg transition-all text-left cursor-pointer ${
        isWipeout
          ? 'wo-cut-box border-2 font-condensed'
          : 'rounded-xl border backdrop-blur-md font-sans'
      } ${alertRingStyle}`}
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
            <span
              className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                isWipeout
                  ? 'bg-black text-white rounded-none'
                  : 'bg-slate-800 border border-slate-700 text-white'
              }`}
            >
              Plan {plan.plan}
            </span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                isWipeout
                  ? 'bg-neutral-200 text-black font-bold rounded-none'
                  : 'text-slate-400 bg-slate-800/70'
              }`}
            >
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
          <p
            className={`text-xs line-clamp-2 leading-relaxed ${
              isWipeout ? 'text-black font-semibold font-condensed' : 'text-slate-300 font-sans'
            }`}
          >
            {plan.objective}
          </p>
        )}

        {/* Requirements Tagging */}
        {plan.requirements && plan.requirements.length > 0 && (
          <div className="flex flex-wrap gap-1 items-center">
            <ShieldCheck className={`h-3 w-3 shrink-0 mr-0.5 ${isWipeout ? 'text-[#ff001e]' : 'text-cyan-400'}`} />
            {plan.requirements.map((req) => (
              <button
                key={req}
                type="button"
                title={`Inspect requirement ${req} in REQUIREMENTS.md`}
                onClick={(e) => {
                  e.stopPropagation();
                  openDocument('.planning/REQUIREMENTS.md');
                }}
                className={`text-[9px] font-mono px-1 py-0.2 rounded border cursor-pointer transition-colors ${
                  isWipeout
                    ? 'bg-neutral-100 text-black border-neutral-300 hover:border-black font-bold'
                    : 'bg-cyan-950/60 text-cyan-300 border border-cyan-800/40 hover:border-cyan-400 hover:bg-cyan-900/60'
                }`}
              >
                {req}
              </button>
            ))}
          </div>
        )}

        {/* Task Progress Bar */}
        <div className="space-y-1 pt-1">
          <div
            className={`flex items-center justify-between text-[10px] font-mono ${
              isWipeout ? 'text-black font-bold font-mono-tech' : 'text-slate-400'
            }`}
          >
            <span>Progress</span>
            <span>
              {completedTasks}/{totalTasks} ({progressPercent}%)
            </span>
          </div>
          <div
            className={`w-full overflow-hidden ${
              isWipeout ? 'bg-neutral-200 h-1.5' : 'bg-slate-800 rounded-full h-1.5'
            }`}
          >
            <div
              className={`h-full transition-all duration-300 ${
                isWipeout
                  ? plan.status === 'completed'
                    ? 'bg-emerald-600'
                    : 'bg-[#ff001e]'
                  : plan.status === 'completed'
                  ? 'bg-emerald-400 rounded-full'
                  : 'bg-cyan-500 rounded-full'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Footer inspect link & comment counter */}
        <div
          className={`pt-2 border-t flex items-center justify-between text-[11px] ${
            isWipeout ? 'border-neutral-200' : 'border-slate-800/80'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`font-mono text-[10px] ${
                isWipeout ? 'text-black font-bold font-mono-tech' : 'text-slate-500'
              }`}
            >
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
                className={`inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.2 rounded-full cursor-pointer transition-colors ${
                  isWipeout
                    ? 'text-black bg-neutral-100 border border-neutral-300 font-bold'
                    : 'text-cyan-400 bg-cyan-950/70 hover:bg-cyan-900/80 border border-cyan-800/60'
                }`}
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
            className={`inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer transition-colors ${
              isWipeout ? 'text-[#ff001e] hover:text-black font-bold' : 'text-cyan-400 hover:text-cyan-300'
            }`}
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
