import React from 'react';
import { useProjectStore } from '../../../store/project-store.ts';
import { playTelemetrySound } from '../telemetry-sound.ts';
import { WipeoutCutBox } from '../WipeoutCutBox.tsx';
import { TechBorderCorners } from '../TechBorderCorners.tsx';
import type { Phase } from '@gsd-viz/shared';

export interface WipeoutLeftSidebarProps {
  className?: string;
  onPhaseSelect?: (phaseId: string) => void;
}

export const WipeoutLeftSidebar: React.FC<WipeoutLeftSidebarProps> = ({
  className = '',
  onPhaseSelect,
}) => {
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const selectPhase = useProjectStore((s) => s.selectPhase);
  const activeAlerts = useProjectStore((s) => s.activeAlerts);

  const phases: Phase[] = projectSnapshot?.phases || [];
  const milestones = projectSnapshot?.milestones || [];

  // Active milestone name or speed class fallback
  const activeMilestone =
    milestones.find((m) => m.status === 'in-progress' || m.status === 'active') ||
    milestones[0];
  const speedClassName = activeMilestone?.title || 'VENOM 2048';

  // Aggregate phase plan metrics
  const totalPlans = phases.reduce((acc, p) => acc + (p.plans?.length || 0), 0);
  const completedPlans = phases.reduce(
    (acc, p) => acc + (p.plans?.filter((plan) => plan.status === 'completed').length || 0),
    0
  );
  const completionPct = totalPlans > 0 ? Math.round((completedPlans / totalPlans) * 100) : 0;

  const handlePhaseClick = (phaseId: string) => {
    playTelemetrySound('click');
    selectPhase(phaseId);
    if (onPhaseSelect) {
      onPhaseSelect(phaseId);
    }
  };

  const hasCriticalAlerts = activeAlerts.some((a) => a.severity === 'critical');
  const alertCount = activeAlerts.length;

  return (
    <aside
      className={`w-full md:w-64 lg:w-72 flex-shrink-0 flex flex-col space-y-4 select-none ${className}`}
      role="complementary"
      aria-label="Enterprise Telemetry Modules"
    >
      {/* Enterprise Modules Card */}
      <div className="bg-white border-2 border-black p-3.5 shadow-sm relative tech-border-corners">
        <TechBorderCorners />
        <div className="text-[10px] font-bold font-mono-tech tracking-widest uppercase text-gray-500 mb-2 flex items-center justify-between">
          <span>■ ENTERPRISE MODULES</span>
          <span className="text-black font-condensed font-black text-xs">
            {phases.length} PHASES
          </span>
        </div>

        <nav
          className="space-y-1.5 font-condensed font-extrabold text-sm max-h-[380px] overflow-y-auto pr-1"
          aria-label="Phases List"
        >
          {phases.length === 0 ? (
            <div className="text-xs font-mono-tech text-gray-400 py-3 text-center">
              NO MODULES LOADED
            </div>
          ) : (
            phases.map((phase) => {
              const phaseId = phase.slug || String(phase.number);
              const isSelected =
                selectedPhaseId === phaseId ||
                selectedPhaseId === phase.slug ||
                selectedPhaseId === String(phase.number) ||
                selectedPhaseId === phase.name;

              const planCount = phase.plans?.length || 0;
              const completedCount =
                phase.plans?.filter((p) => p.status === 'completed').length || 0;

              return (
                <WipeoutCutBox
                  key={phaseId}
                  as="button"
                  cutCorner="bottom-right"
                  onClick={() => handlePhaseClick(phaseId)}
                  className={`w-full text-left px-3 py-2 flex items-center justify-between cursor-pointer transition-all ${
                    isSelected
                      ? 'active-cut-box bg-[#ff001e] text-white shadow-[0_4px_12px_rgba(255,0,30,0.35)]'
                      : 'bg-black text-gray-200 hover:text-white'
                  }`}
                  aria-selected={isSelected}
                >
                  <div className="flex items-center space-x-2 truncate pr-2">
                    <span className="text-xs shrink-0">▶</span>
                    <span className="truncate">
                      PHASE {phase.number !== undefined ? phase.number : phase.id}: {phase.name}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-mono-tech px-1.5 py-0.5 rounded shrink-0 ${
                      isSelected
                        ? 'bg-black/50 text-white font-bold'
                        : 'bg-white/20 text-gray-200'
                    }`}
                  >
                    {completedCount}/{planCount}
                  </span>
                </WipeoutCutBox>
              );
            })
          )}
        </nav>
      </div>

      {/* Speed Class (Milestone) Card */}
      <div className="bg-white border-2 border-black p-3.5 relative shadow-sm">
        <div className="text-[10px] font-bold font-mono-tech tracking-widest uppercase text-gray-500 mb-1">
          ■ SPEED CLASS
        </div>
        <div className="font-condensed font-black text-2xl uppercase tracking-tight text-black flex items-center justify-between">
          <span className="truncate pr-2">{speedClassName}</span>
          <span className="text-xs font-mono-tech text-[#ff001e] font-bold shrink-0">LIVE</span>
        </div>
        <div className="mt-2 text-xs font-mono-tech text-gray-600 space-y-1.5 border-t border-gray-200 pt-2">
          <div className="flex justify-between">
            <span>GRID NODES:</span>
            <span className="text-black font-bold">
              {completedPlans} / {totalPlans} ONLINE
            </span>
          </div>
          <div className="flex justify-between">
            <span>COMPLETION:</span>
            <span className="text-black font-bold">{completionPct}% MATRIX</span>
          </div>
          <div className="flex justify-between">
            <span>TRANSMISSION:</span>
            <span className="text-green-700 font-bold">ENCRYPTED</span>
          </div>
          <div className="flex justify-between">
            <span>WEAPONS:</span>
            <span className="text-[#ff001e] font-bold">RESTRICTED</span>
          </div>
        </div>
      </div>

      {/* Runtime Health Card */}
      <div className="bg-[#0b0c10] text-white p-3.5 border-2 border-black relative">
        <div className="text-[9px] font-mono-tech text-gray-400 uppercase tracking-widest">
          ■ RUNTIME HEALTH
        </div>
        <div className="flex items-center space-x-2 mt-1.5">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              hasCriticalAlerts
                ? 'bg-[#ff001e] animate-ping'
                : alertCount > 0
                ? 'bg-amber-400 animate-pulse'
                : 'bg-emerald-400 animate-pulse'
            }`}
          />
          <span className="font-condensed font-black text-base tracking-wide text-white uppercase">
            {hasCriticalAlerts
              ? 'CRITICAL ANOMALY'
              : alertCount > 0
              ? `${alertCount} ANOMALIES DETECTED`
              : 'ALL SYSTEMS OPERATIONAL'}
          </span>
        </div>
        <div className="mt-2 text-[11px] font-mono-tech text-gray-400 flex items-center justify-between">
          <span>SYNC PULSE: 99.98%</span>
          <span className="text-emerald-400 font-bold">STABLE</span>
        </div>
      </div>
    </aside>
  );
};
