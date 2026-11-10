import React, { useState, useMemo } from 'react';
import {
  ChevronRight,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  FolderTree,
  Milestone as MilestoneIcon,
  Layers,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  Circle,
  FileCode,
  Zap,
  ExternalLink,
} from 'lucide-react';
import { useProjectStore } from '../../../store/project-store.ts';
import type { Milestone, Task, Status } from '@gsd-viz/shared';
import { getPlanDocumentPath } from '../../../utils/plan-path.ts';

const getStatusBadge = (status: Status) => {
  switch (status) {
    case 'completed':
      return {
        icon: CheckCircle2,
        bg: 'bg-emerald-950/70 border-emerald-800/80 text-emerald-400',
        text: 'Completed',
      };
    case 'in-progress':
      return {
        icon: Clock,
        bg: 'bg-cyan-950/70 border-cyan-800/80 text-cyan-400 animate-pulse',
        text: 'In Progress',
      };
    case 'blocked':
      return {
        icon: AlertCircle,
        bg: 'bg-rose-950/70 border-rose-800/80 text-rose-400',
        text: 'Blocked',
      };
    case 'pending':
      return {
        icon: Circle,
        bg: 'bg-amber-950/70 border-amber-800/80 text-amber-400',
        text: 'Pending',
      };
    case 'planned':
    default:
      return {
        icon: Circle,
        bg: 'bg-slate-800/80 border-slate-700/80 text-slate-400',
        text: 'Planned',
      };
  }
};

const getTaskTypeIcon = (type: Task['type']) => {
  switch (type) {
    case 'tracer':
      return (
        <span title="Tracer Task">
          <Zap className="h-3.5 w-3.5 text-amber-400" />
        </span>
      );
    case 'checkpoint':
      return (
        <span title="Checkpoint Task">
          <AlertCircle className="h-3.5 w-3.5 text-rose-400" />
        </span>
      );
    case 'auto':
    default:
      return (
        <span title="Automated Task">
          <FileCode className="h-3.5 w-3.5 text-cyan-400" />
        </span>
      );
  }
};

export const ProjectTreeView: React.FC = () => {
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const openDocument = useProjectStore((s) => s.openDocument);
  const simulatedPlanStatuses = useProjectStore((s) => s.simulatedPlanStatuses);

  // Set of expanded node IDs: 'm-<id>', 'p-<id>', 'pl-<id>'
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(() => new Set(['m-root', 'p-all']));

  // Collect all hierarchy node IDs for expand/collapse all
  const allNodeIds = useMemo(() => {
    const ids: string[] = [];
    if (!projectSnapshot) return ids;

    const milestones = projectSnapshot.milestones || [];
    milestones.forEach((m) => ids.push(`m-${m.id}`));

    const phases = projectSnapshot.phases || [];
    phases.forEach((p) => {
      ids.push(`p-${p.slug || p.number}`);
      (p.plans || []).forEach((pl) => {
        ids.push(`pl-${pl.id}`);
      });
    });

    return ids;
  }, [projectSnapshot]);

  const toggleNode = (id: string) => {
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const expandAll = () => {
    setExpandedNodes(new Set(allNodeIds));
  };

  const collapseAll = () => {
    setExpandedNodes(new Set());
  };

  if (!projectSnapshot) {
    return (
      <div className="p-8 text-center text-slate-500">
        <FolderTree className="h-10 w-10 mx-auto text-slate-600 mb-2" />
        <p className="text-sm">No project snapshot available</p>
      </div>
    );
  }

  const milestones: Milestone[] =
    projectSnapshot.milestones && projectSnapshot.milestones.length > 0
      ? projectSnapshot.milestones
      : [
          {
            id: 'm-default',
            name: projectSnapshot.projectName || 'Active Milestone',
            status: 'in-progress',
            phases: projectSnapshot.phases || [],
          },
        ];

  return (
    <div className="space-y-4">
      {/* Global Toolbar */}
      <div className="flex items-center justify-between bg-slate-900/60 p-3 rounded-xl border border-slate-800">
        <div className="flex items-center gap-2">
          <FolderTree className="h-4 w-4 text-cyan-400" />
          <span className="text-sm font-semibold text-white">Hierarchical Tree Explorer</span>
          <span className="text-xs text-slate-400 font-mono ml-2">
            ({projectSnapshot.phases?.length || 0} phases,{' '}
            {projectSnapshot.phases?.reduce((acc, p) => acc + (p.plans?.length || 0), 0) || 0} plans)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 text-xs font-medium transition-colors cursor-pointer"
          >
            <ChevronsUpDown className="h-3.5 w-3.5 text-cyan-400" />
            <span>Expand All</span>
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 text-xs font-medium transition-colors cursor-pointer"
          >
            <ChevronsDownUp className="h-3.5 w-3.5 text-slate-400" />
            <span>Collapse All</span>
          </button>
        </div>
      </div>

      {/* 4-level Tree View */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-2 font-sans select-none overflow-x-auto shadow-inner">
        {milestones.map((milestone) => {
          const mKey = `m-${milestone.id}`;
          const isMExpanded = expandedNodes.has(mKey);
          const phases = milestone.phases.length > 0 ? milestone.phases : projectSnapshot.phases || [];
          const mBadge = getStatusBadge(milestone.status);
          const MIcon = mBadge.icon;

          return (
            <div key={mKey} className="space-y-1">
              {/* Level 1: Milestone */}
              <div
                onClick={() => toggleNode(mKey)}
                className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/90 border border-slate-800/80 hover:border-slate-700 hover:bg-slate-900 transition cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-slate-400 group-hover:text-cyan-400 transition-colors">
                    {isMExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </span>
                  <MilestoneIcon className="h-4 w-4 text-cyan-400" />
                  <span className="font-semibold text-sm text-white">{milestone.name}</span>
                  {milestone.version && (
                    <span className="text-xs font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                      {milestone.version}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-mono">
                    {phases.length} {phases.length === 1 ? 'phase' : 'phases'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${mBadge.bg}`}
                  >
                    <MIcon className="h-3 w-3" />
                    <span>{mBadge.text}</span>
                  </span>
                </div>
              </div>

              {/* Level 2: Phases */}
              {isMExpanded && (
                <div className="ml-5 pl-3 border-l border-slate-800/80 space-y-2 mt-1">
                  {phases.map((phase) => {
                    const pKey = `p-${phase.slug || phase.number}`;
                    const isPExpanded = expandedNodes.has(pKey);
                    const plans = phase.plans || [];
                    const pBadge = getStatusBadge(phase.status);
                    const PIcon = pBadge.icon;

                    return (
                      <div key={pKey} className="space-y-1">
                        <div
                          onClick={() => toggleNode(pKey)}
                          className="flex items-center justify-between p-2 rounded-lg bg-slate-900/50 border border-slate-850 hover:border-slate-700 hover:bg-slate-850 transition cursor-pointer group"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="text-slate-400 group-hover:text-cyan-400 transition-colors">
                              {isPExpanded ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                            </span>
                            <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/60 font-semibold">
                              Phase {String(phase.number).padStart(2, '0')}
                            </span>
                            <Layers className="h-3.5 w-3.5 text-cyan-400" />
                            <span className="font-medium text-xs text-slate-200">{phase.name}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            {phase.goal && (
                              <span className="text-[11px] text-slate-400 max-w-xs truncate hidden lg:inline">
                                {phase.goal}
                              </span>
                            )}
                            <span className="text-xs text-slate-400 font-mono">
                              {plans.length} {plans.length === 1 ? 'plan' : 'plans'}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${pBadge.bg}`}
                            >
                              <PIcon className="h-2.5 w-2.5" />
                              <span>{pBadge.text}</span>
                            </span>
                          </div>
                        </div>

                        {/* Level 3: Plans */}
                        {isPExpanded && (
                          <div className="ml-5 pl-3 border-l border-slate-800/80 space-y-1.5 mt-1">
                            {plans.length === 0 ? (
                              <div className="text-xs text-slate-500 italic p-1">No plans in phase</div>
                            ) : (
                              plans.map((plan) => {
                                const plKey = `pl-${plan.id}`;
                                const isPlExpanded = expandedNodes.has(plKey);
                                const tasks = plan.tasks || [];
                                const effectiveStatus: Status =
                                  simulatedPlanStatuses[plan.id] || plan.status || 'planned';
                                const plBadge = getStatusBadge(effectiveStatus);
                                const PlIcon = plBadge.icon;
                                const completedTasks = tasks.filter((t) => t.status === 'completed').length;
                                const phaseSlug = phase.slug || `phase-${phase.number}`;
                                const docPath = getPlanDocumentPath(phaseSlug, plan.id);

                                return (
                                  <div key={plKey} className="space-y-1">
                                    <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900/30 border border-slate-800/60 hover:bg-slate-800/40 hover:border-slate-700/80 transition group">
                                      <div className="flex items-center gap-2 flex-1 min-w-0">
                                        {tasks.length > 0 ? (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              toggleNode(plKey);
                                            }}
                                            className="text-slate-500 hover:text-cyan-400 transition cursor-pointer p-0.5"
                                          >
                                            {isPlExpanded ? (
                                              <ChevronDown className="h-3 w-3" />
                                            ) : (
                                              <ChevronRight className="h-3 w-3" />
                                            )}
                                          </button>
                                        ) : (
                                          <span className="w-4" />
                                        )}
                                        <span className="font-mono text-[11px] font-bold text-cyan-400">
                                          {plan.id}
                                        </span>
                                        <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                        <span
                                          onClick={() => openDocument(docPath)}
                                          className="text-xs text-slate-200 truncate cursor-pointer hover:text-cyan-300 hover:underline"
                                          title={plan.objective || `Plan ${plan.id}`}
                                        >
                                          {plan.objective || `Plan ${plan.id}`}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0">
                                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                                          Wave {plan.wave ?? 1}
                                        </span>
                                        <span className="text-xs font-mono text-slate-400">
                                          {completedTasks}/{tasks.length}
                                        </span>
                                        <span
                                          className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${plBadge.bg}`}
                                        >
                                          <PlIcon className="h-2.5 w-2.5" />
                                          <span>{plBadge.text}</span>
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => openDocument(docPath)}
                                          title="Open Plan Drawer"
                                          className="p-1 rounded text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition cursor-pointer"
                                        >
                                          <ExternalLink className="h-3 w-3" />
                                        </button>
                                      </div>
                                    </div>

                                    {/* Level 4: Tasks */}
                                    {isPlExpanded && tasks.length > 0 && (
                                      <div className="ml-6 pl-3 border-l border-slate-800/80 space-y-1 mt-1">
                                        {tasks.map((task, idx) => {
                                          const isDone = task.status === 'completed';
                                          return (
                                            <div
                                              key={task.id || `${plan.id}-task-${idx}`}
                                              className="flex items-center justify-between p-1.5 rounded-md bg-slate-950/60 border border-slate-800/40 text-xs hover:border-slate-700 transition"
                                            >
                                              <div className="flex items-center gap-2 min-w-0">
                                                <div className="shrink-0">{getTaskTypeIcon(task.type)}</div>
                                                <span
                                                  className={`font-mono text-[10px] ${
                                                    isDone
                                                      ? 'text-slate-500 line-through'
                                                      : 'text-slate-300'
                                                  }`}
                                                >
                                                  {task.name}
                                                </span>
                                              </div>

                                              <div className="flex items-center gap-2 shrink-0">
                                                {task.verify && (
                                                  <span className="text-[10px] font-mono text-slate-500 max-w-[150px] truncate hidden md:inline">
                                                    {task.verify}
                                                  </span>
                                                )}
                                                <span
                                                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                                                    isDone
                                                      ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-900/60'
                                                      : 'bg-slate-800/60 text-slate-400 border border-slate-700/60'
                                                  }`}
                                                >
                                                  {task.status}
                                                </span>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
