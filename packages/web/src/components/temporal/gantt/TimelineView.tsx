import React, { useState } from 'react';
import {
  Milestone as MilestoneIcon,
  Layers,
  CheckCircle2,
  Clock,
  CircleDashed,
  Calendar,
  BarChart2,
  ExternalLink,
} from 'lucide-react';
import type { Phase } from '@gsd-viz/shared';
import { useProjectStore } from '../../../store/project-store.ts';
import { GanttChart } from './GanttChart.tsx';
import { getPlanDocumentPath } from '../../../utils/plan-path.ts';

export interface TimelineViewProps {
  onNavigateToPhase?: (phaseId: string) => void;
}

export const TimelineView: React.FC<TimelineViewProps> = ({ onNavigateToPhase }) => {
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const selectPhase = useProjectStore((s) => s.selectPhase);
  const openDocument = useProjectStore((s) => s.openDocument);

  // View mode toggle: 'timeline' (macro) vs 'gantt' (granular phase CPM)
  const [activeTab, setActiveTab] = useState<'timeline' | 'gantt'>('timeline');

  if (!projectSnapshot) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-slate-500 font-mono text-sm">
        No project snapshot available.
      </div>
    );
  }

  const { milestones = [], phases = [] } = projectSnapshot;

  // Find currently active phase
  const activePhase =
    phases.find(
      (p) =>
        p.slug === selectedPhaseId ||
        String(p.number) === selectedPhaseId ||
        p.name === selectedPhaseId
    ) || phases[0];

  const handleSelectPhase = (phase: Phase) => {
    const id = phase.slug || String(phase.number);
    selectPhase(id);
    onNavigateToPhase?.(id);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-800 text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            Completed
          </span>
        );
      case 'in-progress':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-950/70 border border-cyan-800 text-cyan-400">
            <Clock className="h-3 w-3 animate-spin" />
            Active
          </span>
        );
      case 'blocked':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-950/70 border border-rose-800 text-rose-400">
            Blocked
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800/80 border border-slate-700 text-slate-400">
            <CircleDashed className="h-3 w-3" />
            Planned
          </span>
        );
    }
  };

  // Compute phase completion statistics
  const getPhaseStats = (phase: Phase) => {
    const totalPlans = phase.plans?.length || 0;
    const completedPlans = phase.plans?.filter((p) => p.status === 'completed').length || 0;
    const percent = totalPlans > 0 ? Math.round((completedPlans / totalPlans) * 100) : 0;
    return { totalPlans, completedPlans, percent };
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 rounded-xl border border-slate-800 overflow-hidden shadow-2xl">
      {/* View Switcher Header */}
      <div className="flex flex-wrap items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-950/70 border border-cyan-800/50 text-cyan-400 shadow-md">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-wide flex items-center gap-2">
              Temporal Management Roadmap
              <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono font-normal">
                VIEW-02 / VIEW-03
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              Macro milestone timeline and granular CPM critical path schedules
            </p>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center rounded-lg bg-slate-950 p-1 border border-slate-800 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('timeline')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer ${
              activeTab === 'timeline'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Project Roadmap</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('gantt')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer ${
              activeTab === 'gantt'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart2 className="h-3.5 w-3.5" />
            <span>Phase Gantt ({activePhase ? `Phase ${activePhase.number}` : 'CPM'})</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto p-6 bg-slate-950/70">
        {activeTab === 'gantt' ? (
          activePhase ? (
            <div className="h-full">
              <GanttChart
                phase={activePhase}
                onSelectPlan={(planId) => {
                  const path = getPlanDocumentPath(activePhase.slug, planId);
                  openDocument(path);
                }}
              />
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500">
              Select a phase to view its critical path Gantt schedule.
            </div>
          )
        ) : (
          /* Macro Project Timeline View */
          <div className="max-w-5xl mx-auto space-y-8">
            {/* Milestones Section */}
            {milestones.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-300 uppercase tracking-wider">
                  <MilestoneIcon className="h-4 w-4 text-cyan-400" />
                  <span>Strategic Milestones</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {milestones.map((milestone) => (
                    <div
                      key={milestone.id}
                      className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-lg hover:border-slate-700 transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono text-cyan-400 font-semibold">
                            {milestone.version || milestone.id}
                          </span>
                          {getStatusBadge(milestone.status)}
                        </div>
                        <h3 className="text-sm font-bold text-white">
                          {milestone.name}
                        </h3>
                      </div>
                      <div className="pt-3 mt-3 border-t border-slate-800/80 text-xs text-slate-400 flex items-center justify-between font-mono">
                        <span>{milestone.phases?.length || 0} phases</span>
                        <span className="text-cyan-400/80">Roadmap Target</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Chronological Phase Progression */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-300 uppercase tracking-wider">
                  <Layers className="h-4 w-4 text-cyan-400" />
                  <span>Phase Iterations</span>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  Click phase card to inspect CPM Gantt
                </span>
              </div>

              <div className="relative pl-6 border-l-2 border-slate-800/80 space-y-6">
                {phases.map((phase) => {
                  const isCurrent =
                    phase.slug === selectedPhaseId ||
                    String(phase.number) === selectedPhaseId;
                  const stats = getPhaseStats(phase);

                  return (
                    <div key={phase.slug || phase.number} className="relative group">
                      {/* Node bullet marker along the timeline axis */}
                      <div
                        className={`absolute -left-[31px] top-4 h-4 w-4 rounded-full border-2 transition-all ${
                          isCurrent
                            ? 'bg-cyan-500 border-cyan-300 ring-4 ring-cyan-500/20'
                            : phase.status === 'completed'
                            ? 'bg-emerald-500 border-emerald-300'
                            : 'bg-slate-900 border-slate-700'
                        }`}
                      />

                      {/* Phase Card */}
                      <div
                        onClick={() => handleSelectPhase(phase)}
                        className={`rounded-xl border p-4 transition-all cursor-pointer backdrop-blur-sm ${
                          isCurrent
                            ? 'bg-cyan-950/20 border-cyan-500/70 ring-1 ring-cyan-500/40 shadow-cyan-950/50 shadow-lg'
                            : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900/90 shadow-md'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-white px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                              Phase {phase.number}
                            </span>
                            <h3 className="text-sm font-bold text-slate-100 group-hover:text-cyan-300 transition-colors">
                              {phase.name}
                            </h3>
                          </div>
                          <div className="flex items-center gap-2">
                            {getStatusBadge(phase.status)}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectPhase(phase);
                                setActiveTab('gantt');
                              }}
                              className="text-slate-400 hover:text-cyan-400 p-1 transition-colors"
                              title="Switch to Phase Gantt"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {phase.goal && (
                          <p className="text-xs text-slate-400 mb-3 line-clamp-2 leading-relaxed">
                            {phase.goal}
                          </p>
                        )}

                        {/* Progress bar */}
                        <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                            <span>
                              {stats.completedPlans} of {stats.totalPlans} plans completed
                            </span>
                            <span className="font-bold text-slate-300">
                              {stats.percent}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-1.5 rounded-full transition-all duration-300 ${
                                phase.status === 'completed'
                                  ? 'bg-emerald-400'
                                  : 'bg-cyan-500'
                              }`}
                              style={{ width: `${stats.percent}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
