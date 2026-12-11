import React, { useState } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { Layers, CheckCircle2, CircleDashed, Clock, ChevronRight, FileText, Plus } from 'lucide-react';
import type { Status } from '@gsd-viz/shared';
import { getPhaseContextDocumentPath } from '../../utils/plan-path.ts';
import { CreatePhaseModal } from '../workbench/CreatePhaseModal.tsx';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';

function StatusBadge({ status }: { status: Status }) {
  const badgeStyle = {
    borderRadius: 'var(--theme-corner-radius, 0.25rem)',
  };

  switch (status) {
    case 'completed':
      return (
        <span
          style={badgeStyle}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-1.5 py-0.5"
        >
          <CheckCircle2 className="h-3 w-3" />
          done
        </span>
      );
    case 'in-progress':
      return (
        <span
          style={badgeStyle}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 bg-cyan-950/60 border border-cyan-800/60 px-1.5 py-0.5 animate-pulse"
        >
          <Clock className="h-3 w-3" />
          running
        </span>
      );
    case 'blocked':
      return (
        <span
          style={badgeStyle}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-400 bg-rose-950/60 border border-rose-800/60 px-1.5 py-0.5"
        >
          blocked
        </span>
      );
    default:
      return (
        <span
          style={badgeStyle}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] bg-[var(--bg-muted)] border border-[var(--border-subtle)] px-1.5 py-0.5"
        >
          <CircleDashed className="h-3 w-3" />
          planned
        </span>
      );
  }
}

export const Sidebar: React.FC = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedMilestoneId = useProjectStore((s) => s.selectedMilestoneId);
  const selectMilestone = useProjectStore((s) => s.selectMilestone);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const selectPhase = useProjectStore((s) => s.selectPhase);
  const openDocument = useProjectStore((s) => s.openDocument);

  const allPhases = projectSnapshot?.phases || [];
  const milestones = projectSnapshot?.milestones || [];

  const activeMilestone =
    milestones.find((m) => m.id === selectedMilestoneId) ||
    milestones.find((m) => m.status === 'in-progress') ||
    milestones[milestones.length - 1];

  const phases =
    activeMilestone && activeMilestone.phases.length > 0
      ? activeMilestone.phases
      : allPhases;

  return (
    <aside className="w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col h-full select-none transition-colors duration-150">
      <div className="p-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          Roadmap & Phases
        </span>
        <span className="text-xs text-[var(--text-muted)] font-mono">
          {phases.length} phases
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-4">
        {milestones.length > 0 && (
          <div className="space-y-1">
            <div className="text-[11px] uppercase tracking-wider font-semibold text-[var(--text-muted)] px-2 py-1">
              Milestones
            </div>
            {milestones.map((m) => {
              const isSelected = (activeMilestone?.id === m.id);
              return (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => selectMilestone(m.id)}
                  style={{
                    borderRadius: 'var(--theme-corner-radius, 0.375rem)',
                    clipPath: isSelected ? 'var(--theme-clip-cut, none)' : undefined,
                  }}
                  className={`w-full text-left px-2.5 py-1.5 border flex items-center justify-between text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent-glow)] border-[var(--accent-primary)] text-[var(--text-primary)] font-semibold'
                      : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--text-muted)]'
                  }`}
                >
                  <div className="flex flex-col truncate pr-2">
                    <span className="truncate">{m.name}</span>
                    {m.version && (
                      <span className="text-[10px] text-[var(--text-muted)] font-mono">{m.version}</span>
                    )}
                  </div>
                  <StatusBadge status={m.status} />
                </button>
              );
            })}
          </div>
        )}

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider font-semibold text-[var(--text-muted)] px-2 py-1">
            <span>Phases</span>
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                setIsCreateModalOpen(true);
              }}
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className="flex items-center space-x-1 p-1 hover:bg-[var(--bg-muted)] text-[var(--accent-primary)] hover:opacity-90 transition-all cursor-pointer"
              title="Add Roadmap Phase"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="text-[10px] capitalize">Add</span>
            </button>
          </div>

          {phases.length === 0 ? (
            <div className="p-4 text-center text-xs text-[var(--text-muted)]">
              No phases loaded yet.
            </div>
          ) : (
            phases.map((phase) => {
              const phaseKey = phase.slug || String(phase.number);
              const isSelected = selectedPhaseId === phaseKey || selectedPhaseId === phase.slug || selectedPhaseId === String(phase.number);
              const plansCount = phase.plans?.length || 0;
              const completedPlansCount = phase.plans?.filter((p) => p.status === 'completed').length || 0;

              return (
                <div
                  key={phaseKey}
                  onClick={() => selectPhase(phaseKey)}
                  style={{
                    borderRadius: 'var(--theme-corner-radius, 0.5rem)',
                    clipPath: isSelected ? 'var(--theme-clip-cut, none)' : undefined,
                  }}
                  className={`w-full text-left p-2.5 transition-all flex flex-col gap-1.5 border cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--bg-muted)] border-[var(--accent-primary)] text-[var(--text-primary)] shadow-sm shadow-[var(--accent-glow)]'
                      : 'border-transparent hover:bg-[var(--bg-muted)] hover:border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-semibold truncate flex items-center gap-1.5">
                      <span className="font-mono text-[var(--accent-primary)] text-[11px]">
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
                          openDocument(getPhaseContextDocumentPath(phaseSlug, phase.number));
                        }}
                        style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)] transition-colors cursor-pointer"
                      >
                        <FileText className="h-3 w-3" />
                      </button>
                      <ChevronRight
                        className={`h-3.5 w-3.5 transition-transform ${
                          isSelected ? 'rotate-90 text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <StatusBadge status={phase.status} />
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {completedPlansCount}/{plansCount} plans
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Create Phase Modal */}
      <CreatePhaseModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </aside>
  );
};
