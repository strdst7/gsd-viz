import React from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { Layers, CheckCircle2, CircleDashed, Clock, ChevronRight, FileText } from 'lucide-react';
import type { Status } from '@gsd-viz/shared';

function StatusBadge({ status }: { status: Status }) {
  switch (status) {
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-1.5 py-0.5 rounded">
          <CheckCircle2 className="h-3 w-3" />
          done
        </span>
      );
    case 'in-progress':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 bg-cyan-950/60 border border-cyan-800/60 px-1.5 py-0.5 rounded animate-pulse">
          <Clock className="h-3 w-3" />
          running
        </span>
      );
    case 'blocked':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-400 bg-rose-950/60 border border-rose-800/60 px-1.5 py-0.5 rounded">
          blocked
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 bg-slate-800/60 border border-slate-700/60 px-1.5 py-0.5 rounded">
          <CircleDashed className="h-3 w-3" />
          planned
        </span>
      );
  }
}

export const Sidebar: React.FC = () => {
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const selectPhase = useProjectStore((s) => s.selectPhase);
  const openDocument = useProjectStore((s) => s.openDocument);

  const phases = projectSnapshot?.phases || [];
  const milestones = projectSnapshot?.milestones || [];

  return (
    <aside className="w-64 border-r border-slate-800 bg-slate-900/50 flex flex-col h-full select-none">
      <div className="p-3 border-b border-slate-800 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 text-cyan-400" />
          Roadmap & Phases
        </span>
        <span className="text-xs text-slate-500 font-mono">
          {phases.length} phases
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-4">
        {milestones.length > 0 && (
          <div className="space-y-1">
            <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 px-2 py-1">
              Milestones
            </div>
            {milestones.map((m) => (
              <div
                key={m.id}
                className="px-2.5 py-1.5 rounded-md bg-slate-800/40 border border-slate-700/40 flex items-center justify-between text-xs"
              >
                <div className="flex flex-col truncate">
                  <span className="font-medium text-slate-200 truncate">{m.name}</span>
                  {m.version && (
                    <span className="text-[10px] text-slate-400 font-mono">{m.version}</span>
                  )}
                </div>
                <StatusBadge status={m.status} />
              </div>
            ))}
          </div>
        )}

        <div className="space-y-1">
          <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 px-2 py-1">
            Phases
          </div>

          {phases.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-400">
              No phases loaded yet.
            </div>
          ) : (
            phases.map((phase) => {
              const phaseKey = phase.slug || String(phase.number);
              const isSelected = selectedPhaseId === phaseKey || selectedPhaseId === phase.slug || selectedPhaseId === String(phase.number);
              const plansCount = phase.plans?.length || 0;
              const completedPlansCount = phase.plans?.filter((p) => p.status === 'completed').length || 0;

              return (
                <button
                  key={phaseKey}
                  type="button"
                  onClick={() => selectPhase(phaseKey)}
                  className={`w-full text-left rounded-lg p-2.5 transition-all flex flex-col gap-1.5 border ${
                    isSelected
                      ? 'bg-cyan-950/40 border-cyan-500/50 text-white shadow-sm shadow-cyan-900/30'
                      : 'border-transparent hover:bg-slate-800/60 hover:border-slate-700/60 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-semibold truncate flex items-center gap-1.5">
                      <span className="font-mono text-cyan-400 text-[11px]">
                        P{String(phase.number).padStart(2, '0')}
                      </span>
                      <span className="truncate">{phase.name}</span>
                    </span>
                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        title="Inspect Phase Spec"
                        onClick={(e) => {
                          e.stopPropagation();
                          const phaseSlug = phase.slug || `phase-${phase.number}`;
                          openDocument(`.planning/phases/${phaseSlug}/${phaseSlug}-CONTEXT.md`);
                        }}
                        className="p-1 rounded text-slate-500 hover:text-cyan-400 hover:bg-slate-800/80 transition-colors cursor-pointer"
                      >
                        <FileText className="h-3 w-3" />
                      </button>
                      <ChevronRight
                        className={`h-3.5 w-3.5 transition-transform ${
                          isSelected ? 'rotate-90 text-cyan-400' : 'text-slate-500'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <StatusBadge status={phase.status} />
                    <span className="font-mono text-[10px] text-slate-400">
                      {completedPlansCount}/{plansCount} plans
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
};
