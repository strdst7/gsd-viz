import React from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { FileText, ArrowRight, ShieldCheck } from 'lucide-react';
import { useProjectStore } from '../../store/project-store.ts';
import type { PlanNodeType } from './graph-types.ts';

export const PlanCardNode: React.FC<NodeProps<PlanNodeType>> = ({ data, selected }) => {
  const { plan, onSelect } = data;
  const openDocument = useProjectStore((s) => s.openDocument);

  const completedTasks = plan.tasks?.filter((t) => t.status === 'completed').length || 0;
  const totalTasks = plan.tasks?.length || 0;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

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

  return (
    <div
      onClick={() => onSelect?.(plan)}
      className={`w-72 rounded-xl border bg-slate-900/90 backdrop-blur-md p-3.5 shadow-lg transition-all text-left cursor-pointer ${
        isSelected
          ? 'border-cyan-400 ring-2 ring-cyan-400/40 shadow-cyan-950/50'
          : isInProgress
            ? 'border-cyan-500/80 shadow-cyan-950/40 animate-pulse'
            : 'border-slate-800 hover:border-slate-700'
      }`}
    >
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
              <span
                key={req}
                className="text-[9px] font-mono px-1 py-0.2 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800/40"
              >
                {req}
              </span>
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

        {/* Footer inspect link */}
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
          <span className="text-slate-500 font-mono text-[10px]">
            {plan.files_modified?.length || 0} files
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const pathGuess = `.planning/phases/${plan.phase}/${plan.id}-PLAN.md`;
              openDocument(pathGuess);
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
