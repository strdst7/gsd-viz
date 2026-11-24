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
function getHeatmapBgClass(
  taskCount: number,
  maxLoad: number,
  isWipeout = false,
  isWipeoutDark = false
): string {
  if (isWipeout) {
    if (isWipeoutDark) {
      if (taskCount === 0) return 'bg-[#12141a] hover:bg-[#1a1d26]';
      const ratio = maxLoad > 0 ? taskCount / maxLoad : 0;
      if (ratio < 0.3) {
        return 'bg-blue-950/40 hover:bg-blue-900/50 border-blue-800 text-blue-300';
      } else if (ratio < 0.6) {
        return 'bg-blue-900/60 hover:bg-blue-800/60 border-blue-500 text-white';
      } else if (ratio < 0.85) {
        return 'bg-amber-950/70 hover:bg-amber-900/70 border-amber-500 text-amber-300';
      } else {
        return 'bg-red-950/80 hover:bg-red-900/80 border-[#ff001e] text-[#ff001e]';
      }
    }
    if (taskCount === 0) return 'bg-neutral-50 hover:bg-neutral-100';
    const ratio = maxLoad > 0 ? taskCount / maxLoad : 0;
    if (ratio < 0.3) {
      return 'bg-blue-50/70 hover:bg-blue-100/70 border-blue-200';
    } else if (ratio < 0.6) {
      return 'bg-blue-100/80 hover:bg-blue-200/80 border-blue-400';
    } else if (ratio < 0.85) {
      return 'bg-orange-100/90 hover:bg-orange-200/90 border-orange-400';
    } else {
      return 'bg-red-100 hover:bg-red-200 border-[#ff001e]';
    }
  }

  if (taskCount === 0) return 'bg-[var(--bg-canvas)]/30 hover:bg-[var(--bg-surface)]/60 text-[var(--text-muted)]';
  const ratio = maxLoad > 0 ? taskCount / maxLoad : 0;

  if (ratio < 0.3) {
    return 'bg-[var(--accent-primary)]/10 hover:bg-[var(--accent-primary)]/20 border-[var(--border-subtle)] text-[var(--text-primary)]';
  } else if (ratio < 0.6) {
    return 'bg-[var(--accent-primary)]/20 hover:bg-[var(--accent-primary)]/30 border-[var(--border-subtle)] text-[var(--text-primary)]';
  } else if (ratio < 0.85) {
    return 'bg-[var(--accent-primary)]/35 hover:bg-[var(--accent-primary)]/45 border-[var(--accent-primary)]/40 text-[var(--text-primary)]';
  } else {
    return 'bg-[var(--accent-primary)]/50 hover:bg-[var(--accent-primary)]/60 border-[var(--accent-primary)] text-[var(--text-primary)]';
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

  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout' || activeTheme === 'wipeout_light' || activeTheme === 'wipeout_dark';
  const isWipeoutDark = activeTheme === 'wipeout_dark';

  const handleOpenPlan = (planId: string) => {
    const matchingPlan = plans.find((p) => p.id === planId);
    const phaseSlug = matchingPlan?.phase || '01';
    openDocument(getPlanDocumentPath(phaseSlug, planId));
  };

  return (
    <div
      className={`flex flex-col h-full rounded-xl border overflow-hidden shadow-2xl ${
        isWipeoutDark
          ? 'bg-[#0b0c10] text-white border-2 border-white'
          : isWipeout
          ? 'bg-white text-black border-2 border-black'
          : 'bg-[var(--bg-canvas)] text-[var(--text-primary)] border-[var(--border-subtle)]'
      } ${className}`}
    >
      {/* Top Header / Metric Bar */}
      <div
        className={`flex flex-wrap items-center justify-between px-6 py-4 border-b gap-4 ${
          isWipeoutDark
            ? 'bg-[#12141a] border-white text-white'
            : isWipeout
            ? 'bg-neutral-100 border-black'
            : 'bg-[var(--bg-surface)]/80 backdrop-blur-md border-[var(--border-subtle)]'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-xl border shadow-md ${
              isWipeoutDark
                ? 'bg-white text-black border-white rounded-none'
                : isWipeout
                ? 'bg-black text-white border-black rounded-none'
                : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--accent-primary)]'
            }`}
          >
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2
              className={`text-base font-bold tracking-wide flex items-center gap-2 ${
                isWipeoutDark
                  ? 'font-condensed font-black text-white uppercase'
                  : isWipeout
                  ? 'font-condensed font-black text-black uppercase'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              Subagent Workload Allocation Matrix
              <span
                className={`text-xs px-2 py-0.5 border font-mono font-normal ${
                  isWipeoutDark
                    ? 'bg-white text-black border-white font-extrabold'
                    : isWipeout
                    ? 'bg-black text-white border-black font-bold'
                    : 'rounded bg-[var(--bg-muted)] text-[var(--accent-primary)] border-[var(--border-subtle)]'
                }`}
              >
                VIEW-04
              </span>
            </h2>
            <p className={`text-xs ${isWipeoutDark ? 'text-gray-300 font-mono-tech' : isWipeout ? 'text-neutral-600 font-mono-tech' : 'text-[var(--text-muted)]'}`}>
              Concurrency distribution across execution waves with automated over-allocation detection
            </p>
          </div>
        </div>

        {/* Global Matrix Indicators */}
        <div className="flex items-center gap-3 text-xs font-mono">
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 border ${
              isWipeoutDark
                ? 'bg-[#1a1d26] border-neutral-700 text-white font-bold'
                : isWipeout
                ? 'bg-white border-black text-black font-bold'
                : 'rounded-lg bg-[var(--bg-surface)] border-[var(--border-subtle)]'
            }`}
          >
            <Layers className={`h-3.5 w-3.5 ${isWipeout ? 'text-[#ff001e]' : 'text-[var(--accent-primary)]'}`} />
            <span className={isWipeoutDark ? 'text-gray-300' : isWipeout ? 'text-neutral-600' : 'text-[var(--text-muted)]'}>Waves:</span>
            <span className={`font-bold ${isWipeoutDark ? 'text-white' : isWipeout ? 'text-black' : 'text-[var(--accent-primary)]'}`}>{waves.length}</span>
          </div>

          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 border ${
              isWipeoutDark
                ? 'bg-[#1a1d26] border-neutral-700 text-white font-bold'
                : isWipeout
                ? 'bg-white border-black text-black font-bold'
                : 'rounded-lg bg-[var(--bg-surface)] border-[var(--border-subtle)]'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            <span className={isWipeoutDark ? 'text-gray-300' : isWipeout ? 'text-neutral-600' : 'text-[var(--text-muted)]'}>Total Tasks:</span>
            <span className={`font-bold ${isWipeoutDark ? 'text-white' : isWipeout ? 'text-black' : 'text-emerald-400'}`}>{totalTasks}</span>
          </div>

          {overallocatedCellsCount > 0 ? (
            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 border animate-pulse ${
                isWipeoutDark
                  ? 'bg-red-950 border-[#ff001e] text-[#ff001e] font-bold'
                  : isWipeout
                  ? 'bg-red-50 border-[#ff001e] text-[#ff001e] font-bold'
                  : 'rounded-lg bg-amber-950/60 border-amber-800/60 text-amber-300'
              }`}
            >
              <AlertTriangle className={`h-3.5 w-3.5 ${isWipeout ? 'text-[#ff001e]' : 'text-amber-400'}`} />
              <span>{overallocatedCellsCount} Overallocated Waves</span>
            </div>
          ) : (
            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 border ${
                isWipeoutDark
                  ? 'bg-emerald-950 border-emerald-500 text-emerald-400 font-bold'
                  : isWipeout
                  ? 'bg-emerald-50 border-emerald-600 text-emerald-800 font-bold'
                  : 'rounded-lg bg-emerald-950/40 border-emerald-800/50 text-emerald-300'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>Optimal Load Balance</span>
            </div>
          )}
        </div>
      </div>

      {/* Main 2D Matrix Table */}
      <div className={`flex-1 overflow-auto p-6 space-y-6 ${isWipeoutDark ? 'bg-[#0b0c10]' : isWipeout ? 'bg-[#f7f9fb]' : 'bg-[var(--bg-canvas)]'}`}>
        <div
          className={`overflow-x-auto border shadow-inner ${
            isWipeoutDark
              ? 'bg-[#12141a] border-2 border-white rounded-none text-white'
              : isWipeout
              ? 'bg-white border-2 border-black rounded-none'
              : 'rounded-xl border-[var(--border-subtle)] bg-[var(--bg-surface)]/40'
          }`}
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr
                className={`border-b ${
                  isWipeoutDark
                    ? 'bg-[#1a1d26] border-white text-white'
                    : isWipeout
                    ? 'bg-neutral-100 border-black'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/80'
                }`}
              >
                <th
                  className={`py-3.5 px-4 font-semibold text-xs uppercase tracking-wider w-64 border-r ${
                    isWipeoutDark
                      ? 'text-white font-condensed font-black border-neutral-700'
                      : isWipeout
                      ? 'text-black font-condensed font-black border-black'
                      : 'text-[var(--text-primary)] border-[var(--border-subtle)]'
                  }`}
                >
                  Subagent Role (Y-Axis)
                </th>
                {waves.map((wave) => {
                  return (
                    <th
                      key={wave}
                      className={`py-3.5 px-4 text-center font-semibold text-xs uppercase tracking-wider border-r last:border-r-0 min-w-40 ${
                        isWipeoutDark
                          ? 'border-neutral-700 text-white'
                          : isWipeout
                          ? 'border-neutral-300'
                          : 'border-[var(--border-subtle)] text-[var(--text-primary)]'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-0.5">
                        <span className={`font-mono ${isWipeoutDark ? 'text-white font-bold font-mono-tech' : isWipeout ? 'text-black font-bold font-mono-tech' : 'text-[var(--accent-primary)]'}`}>
                          Wave {wave}
                        </span>
                        <span className={`text-[10px] font-normal lowercase ${isWipeoutDark ? 'text-gray-400 font-mono-tech' : isWipeout ? 'text-neutral-500 font-mono-tech' : 'text-[var(--text-muted)]'}`}>
                          Execution wave
                        </span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className={`divide-y ${isWipeoutDark ? 'divide-neutral-800' : isWipeout ? 'divide-neutral-200' : 'divide-[var(--border-subtle)]/60'}`}>
              {agentTypes.map((agentType) => {
                const config = AGENT_CONFIGS[agentType];
                const Icon = config.icon;

                return (
                  <tr key={agentType} className={isWipeoutDark ? 'hover:bg-[#1a1d26] transition-colors' : isWipeout ? 'hover:bg-neutral-50 transition-colors' : 'hover:bg-[var(--bg-surface)]/30 transition-colors'}>
                    {/* Agent Role Column */}
                    <td className={`py-4 px-4 border-r ${isWipeoutDark ? 'border-neutral-700 bg-[#12141a]' : isWipeout ? 'border-neutral-300 bg-white' : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60'}`}>
                      <div className="flex items-start gap-3">
                        <div
                          className={`p-2 rounded-lg border shrink-0 mt-0.5 ${
                            isWipeoutDark
                              ? 'bg-[#1a1d26] text-white border-neutral-700'
                              : isWipeout
                              ? 'bg-neutral-100 text-black border-black'
                              : config.accentColor
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <span className={`font-mono text-xs font-bold block truncate ${isWipeoutDark ? 'text-white font-mono-tech' : isWipeout ? 'text-black font-mono-tech' : 'text-[var(--text-primary)]'}`}>
                            {config.label}
                          </span>
                          <p className={`text-[11px] leading-snug line-clamp-2 ${isWipeoutDark ? 'text-gray-300' : isWipeout ? 'text-neutral-700' : 'text-[var(--text-muted)]'}`}>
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
                            className={`py-3 px-3 text-center border-r last:border-r-0 ${isWipeoutDark ? 'border-neutral-800' : isWipeout ? 'border-neutral-200' : 'border-[var(--border-subtle)]/60'}`}
                          >
                            <span className={`text-xs ${isWipeoutDark ? 'text-neutral-600' : isWipeout ? 'text-neutral-400' : 'text-[var(--text-muted)]'}`}>-</span>
                          </td>
                        );
                      }

                      const hasTasks = cell.taskCount > 0;
                      const isSelected =
                        selectedCell?.wave === cell.wave &&
                        selectedCell?.agentType === cell.agentType;
                      const bgClass = getHeatmapBgClass(cell.taskCount, maxWaveLoad, isWipeout, isWipeoutDark);

                      return (
                        <td
                          key={wave}
                          onClick={() => handleCellClick(cell)}
                          className={`py-3 px-3 border-r last:border-r-0 transition-all ${
                            isWipeoutDark ? 'border-neutral-800' : isWipeout ? 'border-neutral-200' : 'border-[var(--border-subtle)]/60'
                          } ${
                            hasTasks ? 'cursor-pointer' : 'cursor-default'
                          } ${
                            isSelected
                              ? isWipeoutDark
                                ? 'ring-2 ring-white bg-blue-900/80 shadow-md'
                                : isWipeout
                                ? 'ring-2 ring-black bg-blue-100/90 shadow-md'
                                : 'ring-2 ring-[var(--accent-primary)] bg-[var(--accent-primary)]/20 shadow-lg'
                              : bgClass
                          }`}
                        >
                          {hasTasks ? (
                            <div className="flex flex-col items-center justify-center gap-1.5 relative group">
                              {/* Over-allocation warning badge */}
                              {cell.isOverallocated && (
                                <div
                                  className={`absolute -top-1 -right-1 flex items-center justify-center p-1 rounded-full shadow-sm ${
                                    isWipeoutDark
                                      ? 'bg-red-950 text-[#ff001e] border border-[#ff001e]'
                                      : isWipeout
                                      ? 'bg-red-100 text-[#ff001e] border border-[#ff001e]'
                                      : 'bg-amber-500/20 text-amber-400 border border-amber-500/60'
                                  }`}
                                  title="Over-allocated: Concurrency threshold exceeded for this agent in Wave"
                                >
                                  <AlertTriangle className="h-3 w-3" />
                                </div>
                              )}

                              {/* Task count badge */}
                              <div className="flex items-center gap-1.5">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold font-mono shadow-sm ${
                                  isWipeoutDark
                                    ? 'bg-white text-black border border-white font-extrabold'
                                    : isWipeout
                                    ? 'bg-black text-white border border-black'
                                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                                }`}>
                                  {cell.taskCount} {cell.taskCount === 1 ? 'task' : 'tasks'}
                                </span>
                              </div>

                              {/* Estimated Duration */}
                              <div className={`flex items-center gap-1 text-[11px] font-mono ${
                                isWipeoutDark ? 'text-gray-300 font-bold' : isWipeout ? 'text-neutral-800 font-bold' : 'text-[var(--text-muted)]'
                              }`}>
                                <Clock className={`h-3 w-3 ${isWipeout ? 'text-[#ff001e]' : 'text-[var(--accent-primary)]'}`} />
                                <span>~{cell.estimatedMinutes}m</span>
                              </div>

                              {/* Plans involved */}
                              <div className="flex flex-wrap items-center justify-center gap-1 pt-0.5 max-w-[140px]">
                                {cell.plans.map((pId) => (
                                  <span
                                    key={pId}
                                    className={`text-[9px] font-mono px-1.5 py-0.2 rounded border ${
                                      isWipeoutDark
                                        ? 'bg-[#1a1d26] text-white font-bold border-neutral-700'
                                        : isWipeout
                                        ? 'bg-neutral-100 text-black font-bold border-neutral-300'
                                        : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                                    }`}
                                  >
                                    {pId}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className={`flex items-center justify-center py-4 font-mono text-xs select-none ${
                              isWipeoutDark ? 'text-neutral-500' : isWipeout ? 'text-neutral-400' : 'text-[var(--text-muted)]'
                            }`}>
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
          <div
            className={`p-5 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200 border ${
              isWipeoutDark
                ? 'bg-[#12141a] border-2 border-white rounded-none shadow-xl text-white'
                : isWipeout
                ? 'bg-white border-2 border-black rounded-none shadow-xl text-black'
                : 'rounded-xl border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl'
            }`}
          >
            <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3 ${
              isWipeoutDark ? 'border-neutral-700' : isWipeout ? 'border-neutral-200' : 'border-[var(--border-subtle)]'
            }`}>
              <div className="flex items-center gap-2">
                <span className={`font-mono text-xs font-semibold px-2 py-0.5 border ${
                  isWipeoutDark
                    ? 'bg-white text-black border-white font-mono-tech font-bold'
                    : isWipeout
                    ? 'bg-black text-white border-black font-mono-tech'
                    : 'rounded bg-[var(--bg-muted)] text-[var(--accent-primary)] border-[var(--border-subtle)]'
                }`}>
                  Wave {selectedCell.wave}
                </span>
                <span className={`font-mono text-xs font-semibold px-2 py-0.5 border ${
                  isWipeoutDark
                    ? 'bg-[#1a1d26] text-white border-neutral-700 font-mono-tech'
                    : isWipeout
                    ? 'bg-neutral-100 text-black border-neutral-300 font-mono-tech'
                    : 'rounded bg-[var(--bg-muted)] text-[var(--text-primary)] border-[var(--border-subtle)]'
                }`}>
                  {selectedCell.agentType}
                </span>
                <span className={`text-xs ${isWipeoutDark ? 'text-gray-300' : isWipeout ? 'text-neutral-800 font-medium' : 'text-[var(--text-muted)]'}`}>
                  {selectedCell.taskCount} assigned tasks (~{selectedCell.estimatedMinutes} mins)
                </span>
              </div>

              {selectedCell.isOverallocated && (
                <div className={`flex items-center gap-1.5 text-xs px-2.5 py-1 border ${
                  isWipeoutDark
                    ? 'text-[#ff001e] bg-red-950 border-[#ff001e] font-bold'
                    : isWipeout
                    ? 'text-[#ff001e] bg-red-50 border-[#ff001e] font-bold'
                    : 'rounded-md text-amber-400 bg-amber-950/60 border-amber-800/60'
                }`}>
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>High Concurrency Warning: Consider splitting across waves</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h4 className={`text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 ${
                isWipeoutDark ? 'text-white font-condensed font-black' : isWipeout ? 'text-black font-condensed font-black' : 'text-[var(--text-primary)]'
              }`}>
                <Info className={`h-3.5 w-3.5 ${isWipeout ? 'text-[#ff001e]' : 'text-[var(--accent-primary)]'}`} />
                Allocated Tasks Breakdown
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedCell.tasks.map(({ planId, task }, idx) => (
                  <div
                    key={`${planId}-${idx}`}
                    className={`flex items-start justify-between gap-3 p-3 border transition-colors ${
                      isWipeoutDark
                        ? 'bg-[#1a1d26] border-neutral-700 hover:border-white rounded-none shadow-sm'
                        : isWipeout
                        ? 'bg-white border-neutral-300 hover:border-black rounded-none shadow-sm'
                        : 'rounded-lg border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenPlan(planId)}
                          className={`font-mono text-xs flex items-center gap-0.5 cursor-pointer underline underline-offset-2 ${
                            isWipeoutDark
                              ? 'text-white hover:text-[#ff001e] font-bold'
                              : isWipeout
                              ? 'text-black hover:text-[#ff001e] font-bold'
                              : 'text-[var(--accent-primary)] hover:opacity-80'
                          }`}
                        >
                          <span>{planId}</span>
                          <ChevronRight className="h-3 w-3" />
                        </button>
                        <span className={`text-[10px] uppercase font-mono px-1.5 py-0.2 border ${
                          isWipeoutDark
                            ? 'bg-[#161822] text-white border-neutral-700 font-bold'
                            : isWipeout
                            ? 'bg-neutral-100 text-black border-neutral-300 font-bold'
                            : 'rounded bg-[var(--bg-muted)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                        }`}>
                          {task.type}
                        </span>
                      </div>
                      <p className={`text-xs font-medium ${isWipeoutDark ? 'text-white font-semibold' : isWipeout ? 'text-black font-semibold' : 'text-[var(--text-primary)]'}`}>{task.name}</p>
                      {task.files && task.files.length > 0 && (
                        <p className={`text-[10px] font-mono truncate ${isWipeoutDark ? 'text-gray-300' : isWipeout ? 'text-neutral-700' : 'text-[var(--text-muted)]'}`}>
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
