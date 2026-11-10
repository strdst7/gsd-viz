import React, { useMemo, useState } from 'react';
import type { Plan } from '@gsd-viz/shared';
import {
  calculateWorkloadMatrix,
  getCellKey,
  type AgentType,
  type AgentAllocationCell,
} from './allocation.ts';
import {
  Users,
  AlertTriangle,
  Bot,
  Brain,
  ShieldCheck,
  Search,
  Clock,
  CheckCircle2,
  Layers,
  ChevronRight,
  Info,
} from 'lucide-react';
import { useProjectStore } from '../../../store/project-store.ts';
import { getPlanDocumentPath } from '../../../utils/plan-path.ts';

export interface WorkloadMatrixProps {
  plans: Plan[];
  className?: string;
}

interface AgentConfig {
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string; // Tailwind class
  badgeColor: string;
  textColor: string;
}

const AGENT_CONFIGS: Record<AgentType, AgentConfig> = {
  'gsd-executor': {
    label: 'gsd-executor',
    description: 'Code implementation, tracer slices & refactor tasks',
    icon: Bot,
    accentColor: 'border-cyan-500/50 bg-cyan-950/40 text-cyan-400',
    badgeColor: 'bg-cyan-950 text-cyan-300 border-cyan-800',
    textColor: 'text-cyan-400',
  },
  'gsd-planner': {
    label: 'gsd-planner',
    description: 'Phase decomposition, task breakdown & dependency planning',
    icon: Brain,
    accentColor: 'border-blue-500/50 bg-blue-950/40 text-blue-400',
    badgeColor: 'bg-blue-950 text-blue-300 border-blue-800',
    textColor: 'text-blue-400',
  },
  'gsd-verifier': {
    label: 'gsd-verifier',
    description: 'Verification gates, test assertions & checkpoints',
    icon: ShieldCheck,
    accentColor: 'border-emerald-500/50 bg-emerald-950/40 text-emerald-400',
    badgeColor: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    textColor: 'text-emerald-400',
  },
  'gsd-project-researcher': {
    label: 'gsd-project-researcher',
    description: 'Discovery audit, library inspection & scaffold synthesis',
    icon: Search,
    accentColor: 'border-purple-500/50 bg-purple-950/40 text-purple-400',
    badgeColor: 'bg-purple-950 text-purple-300 border-purple-800',
    textColor: 'text-purple-400',
  },
};

/**
 * Calculates a CSS background style corresponding to relative load.
 */
function getHeatmapBgClass(taskCount: number, maxLoad: number): string {
  if (taskCount === 0) return 'bg-slate-900/30 hover:bg-slate-900/60';
  const ratio = maxLoad > 0 ? taskCount / maxLoad : 0;

  if (ratio < 0.3) {
    return 'bg-cyan-950/20 hover:bg-cyan-900/30 border-cyan-900/30';
  } else if (ratio < 0.6) {
    return 'bg-cyan-950/50 hover:bg-cyan-900/50 border-cyan-800/50';
  } else if (ratio < 0.85) {
    return 'bg-cyan-900/40 hover:bg-cyan-800/50 border-cyan-700/60';
  } else {
    return 'bg-cyan-600/25 hover:bg-cyan-600/35 border-cyan-500/60';
  }
}

export const WorkloadMatrix: React.FC<WorkloadMatrixProps> = ({
  plans,
  className = '',
}) => {
  const [selectedCell, setSelectedCell] = useState<AgentAllocationCell | null>(null);
  const openDocument = useProjectStore((s) => s.openDocument);

  const matrixData = useMemo(() => {
    return calculateWorkloadMatrix(plans);
  }, [plans]);

  const { waves, agentTypes, cells, maxWaveLoad, totalTasks, overallocatedCellsCount } =
    matrixData;

  const handleCellClick = (cell: AgentAllocationCell) => {
    if (cell.taskCount > 0) {
      setSelectedCell((prev) =>
        prev?.wave === cell.wave && prev?.agentType === cell.agentType ? null : cell
      );
    }
  };

  const handleOpenPlan = (planId: string) => {
    const matchingPlan = plans.find((p) => p.id === planId);
    const phaseSlug = matchingPlan?.phase || '01';
    openDocument(getPlanDocumentPath(phaseSlug, planId));
  };

  return (
    <div
      className={`flex flex-col h-full bg-slate-950 text-slate-100 rounded-xl border border-slate-800 overflow-hidden shadow-2xl ${className}`}
    >
      {/* Top Header / Metric Bar */}
      <div className="flex flex-wrap items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-950/70 border border-cyan-800/50 text-cyan-400 shadow-md">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-wide flex items-center gap-2">
              Subagent Workload Allocation Matrix
              <span className="text-xs px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800/60 font-mono font-normal">
                VIEW-04
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Concurrency distribution across execution waves with automated over-allocation detection
            </p>
          </div>
        </div>

        {/* Global Matrix Indicators */}
        <div className="flex items-center gap-3 text-xs font-mono">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
            <Layers className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-slate-400">Waves:</span>
            <span className="text-cyan-300 font-bold">{waves.length}</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-slate-400">Total Tasks:</span>
            <span className="text-emerald-300 font-bold">{totalTasks}</span>
          </div>

          {overallocatedCellsCount > 0 ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-950/60 border border-amber-800/60 text-amber-300 animate-pulse">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              <span>{overallocatedCellsCount} Overallocated Waves</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/40 border border-emerald-800/50 text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>Optimal Load Balance</span>
            </div>
          )}
        </div>
      </div>

      {/* Main 2D Matrix Table */}
      <div className="flex-1 overflow-auto p-6 space-y-6">
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/40 shadow-inner">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/80">
                <th className="py-3.5 px-4 font-semibold text-xs text-slate-300 uppercase tracking-wider w-64 border-r border-slate-800">
                  Subagent Role (Y-Axis)
                </th>
                {waves.map((wave) => {
                  return (
                    <th
                      key={wave}
                      className="py-3.5 px-4 text-center font-semibold text-xs text-slate-300 uppercase tracking-wider border-r border-slate-800/80 last:border-r-0 min-w-40"
                    >
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="font-mono text-cyan-400">Wave {wave}</span>
                        <span className="text-[10px] text-slate-500 font-normal lowercase">
                          Execution wave
                        </span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {agentTypes.map((agentType) => {
                const config = AGENT_CONFIGS[agentType];
                const Icon = config.icon;

                return (
                  <tr key={agentType} className="hover:bg-slate-900/30 transition-colors">
                    {/* Agent Role Column */}
                    <td className="py-4 px-4 border-r border-slate-800 bg-slate-950/60">
                      <div className="flex items-start gap-3">
                        <div
                          className={`p-2 rounded-lg border shrink-0 mt-0.5 ${config.accentColor}`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <span className="font-mono text-xs font-bold text-slate-200 block truncate">
                            {config.label}
                          </span>
                          <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                            {config.description}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Wave Cells */}
                    {waves.map((wave) => {
                      const cellKey = getCellKey(wave, agentType);
                      const cell = cells.get(cellKey);
                      if (!cell) {
                        return (
                          <td
                            key={wave}
                            className="py-3 px-3 text-center border-r border-slate-800/60 last:border-r-0"
                          >
                            <span className="text-xs text-slate-600">-</span>
                          </td>
                        );
                      }

                      const hasTasks = cell.taskCount > 0;
                      const isSelected =
                        selectedCell?.wave === cell.wave &&
                        selectedCell?.agentType === cell.agentType;
                      const bgClass = getHeatmapBgClass(cell.taskCount, maxWaveLoad);

                      return (
                        <td
                          key={wave}
                          onClick={() => handleCellClick(cell)}
                          className={`py-3 px-3 border-r border-slate-800/60 last:border-r-0 transition-all ${
                            hasTasks ? 'cursor-pointer' : 'cursor-default'
                          } ${
                            isSelected
                              ? 'ring-2 ring-cyan-400 bg-cyan-950/70 shadow-lg'
                              : bgClass
                          }`}
                        >
                          {hasTasks ? (
                            <div className="flex flex-col items-center justify-center gap-1.5 relative group">
                              {/* Over-allocation warning badge */}
                              {cell.isOverallocated && (
                                <div
                                  className="absolute -top-1 -right-1 flex items-center justify-center p-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/60 shadow-sm"
                                  title="Over-allocated: Concurrency threshold exceeded for this agent in Wave"
                                >
                                  <AlertTriangle className="h-3 w-3" />
                                </div>
                              )}

                              {/* Task count badge */}
                              <div className="flex items-center gap-1.5">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold font-mono bg-slate-900/90 text-white border border-slate-700 shadow-sm">
                                  {cell.taskCount} {cell.taskCount === 1 ? 'task' : 'tasks'}
                                </span>
                              </div>

                              {/* Estimated Duration */}
                              <div className="flex items-center gap-1 text-[11px] font-mono text-slate-400">
                                <Clock className="h-3 w-3 text-cyan-400" />
                                <span>~{cell.estimatedMinutes}m</span>
                              </div>

                              {/* Plans involved */}
                              <div className="flex flex-wrap items-center justify-center gap-1 pt-0.5 max-w-[140px]">
                                {cell.plans.map((pId) => (
                                  <span
                                    key={pId}
                                    className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-950/80 text-slate-400 border border-slate-800"
                                  >
                                    {pId}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center py-4 text-slate-700 font-mono text-xs select-none">
                              idle
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Selected Cell Detail Panel */}
        {selectedCell && (
          <div className="rounded-xl border border-cyan-800/60 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-5 shadow-2xl space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                  Wave {selectedCell.wave}
                </span>
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  {selectedCell.agentType}
                </span>
                <span className="text-xs text-slate-400">
                  {selectedCell.taskCount} assigned tasks (~{selectedCell.estimatedMinutes} mins)
                </span>
              </div>

              {selectedCell.isOverallocated && (
                <div className="flex items-center gap-1.5 text-xs text-amber-400 bg-amber-950/60 px-2.5 py-1 rounded-md border border-amber-800/60">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>High Concurrency Warning: Consider splitting across waves</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-cyan-400" />
                Allocated Tasks Breakdown
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedCell.tasks.map(({ planId, task }, idx) => (
                  <div
                    key={`${planId}-${idx}`}
                    className="flex items-start justify-between gap-3 p-3 rounded-lg border border-slate-800 bg-slate-950/60 hover:border-slate-700 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenPlan(planId)}
                          className="font-mono text-xs text-cyan-400 hover:text-cyan-300 underline underline-offset-2 flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>{planId}</span>
                          <ChevronRight className="h-3 w-3" />
                        </button>
                        <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                          {task.type}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200 font-medium">{task.name}</p>
                      {task.files && task.files.length > 0 && (
                        <p className="text-[10px] text-slate-500 font-mono truncate">
                          {task.files.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
