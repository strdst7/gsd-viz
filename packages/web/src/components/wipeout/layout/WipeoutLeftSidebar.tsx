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
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isDark = activeTheme === 'wipeout_dark';
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedMilestoneId = useProjectStore((s) => s.selectedMilestoneId);
  const selectMilestone = useProjectStore((s) => s.selectMilestone);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const selectPhase = useProjectStore((s) => s.selectPhase);
  const activeAlerts = useProjectStore((s) => s.activeAlerts);

  const allPhases: Phase[] = projectSnapshot?.phases || [];
  const milestones = projectSnapshot?.milestones || [];

  // Active milestone
  const activeMilestone =
    milestones.find((m) => m.id === selectedMilestoneId) ||
    milestones.find((m) => m.status === 'in-progress') ||
    milestones[milestones.length - 1] ||
    milestones[0];

  const currentMilestoneId = activeMilestone?.id || selectedMilestoneId || milestones[milestones.length - 1]?.id || 'v1.0';
  const milestoneName = activeMilestone?.name || activeMilestone?.id || 'ACTIVE MILESTONE';

  // Visible phases restricted to active milestone if populated, otherwise all phases
  const visiblePhases: Phase[] =
    activeMilestone && activeMilestone.phases.length > 0
      ? activeMilestone.phases
      : allPhases;

  // Aggregate phase plan metrics for visible phases
  const totalPlans = visiblePhases.reduce((acc, p) => acc + (p.plans?.length || 0), 0);
  const completedPlans = visiblePhases.reduce(
    (acc, p) => acc + (p.plans?.filter((plan) => plan.status === 'completed').length || 0),
    0
  );
  const completionPct = totalPlans > 0 ? Math.round((completedPlans / totalPlans) * 100) : 0;

  const handleMilestoneChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    playTelemetrySound('nav');
    selectMilestone(e.target.value);
  };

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
      {/* Milestone Selector Card */}
      <div
        className={`p-3.5 relative shadow-sm tech-border-corners border-2 ${
          isDark
            ? 'bg-[#12141a] border-white text-white'
            : 'bg-white border-black text-black'
        }`}
      >
        <TechBorderCorners />
        <div
          className={`text-[10px] font-bold font-mono-tech tracking-widest uppercase mb-1 flex items-center justify-between ${
            isDark ? 'text-gray-300' : 'text-neutral-800'
          }`}
        >
          <span>■ ACTIVE MILESTONE</span>
          <span
            className={`text-[10px] font-mono-tech font-bold uppercase px-1.5 py-0.5 rounded ${
              activeMilestone?.status === 'completed'
                ? isDark
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-500'
                  : 'bg-emerald-100 text-emerald-800'
                : isDark
                  ? 'bg-red-950 text-[#ff001e] border border-red-500'
                  : 'bg-red-100 text-[#ff001e]'
            }`}
          >
            {activeMilestone?.status === 'completed' ? 'SHIPPED' : 'IN PROGRESS'}
          </span>
        </div>

        {/* Milestone Dropdown / Switcher */}
        {milestones.length > 1 ? (
          <div className="mt-1">
            <select
              value={currentMilestoneId}
              onChange={handleMilestoneChange}
              className={`w-full border-2 font-condensed font-black text-lg uppercase tracking-tight py-1 px-2 cursor-pointer focus:outline-none focus:border-[#ff001e] ${
                isDark
                  ? 'bg-[#1a1d26] border-white text-white'
                  : 'bg-neutral-100 border-black text-black'
              }`}
              aria-label="Select Milestone"
            >
              {milestones.map((m) => (
                <option
                  key={m.id}
                  value={m.id}
                  className={isDark ? 'bg-[#1a1d26] text-white font-bold' : 'text-black font-bold'}
                >
                  {m.id} {m.name ? `— ${m.name.replace(/^v[0-9.]+\s*[-—:\s]*/i, '')}` : ''}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div
            className={`font-condensed font-black text-xl uppercase tracking-tight truncate ${
              isDark ? 'text-white' : 'text-black'
            }`}
            title={milestoneName}
          >
            {milestoneName}
          </div>
        )}

        <div
          className={`mt-2 text-xs font-mono-tech space-y-1.5 border-t pt-2 ${
            isDark ? 'text-gray-300 border-neutral-700' : 'text-neutral-800 border-neutral-300'
          }`}
        >
          <div className="flex justify-between">
            <span>PLANS EXECUTED:</span>
            <span className={`font-bold ${isDark ? 'text-white' : 'text-black'}`}>
              {completedPlans} / {totalPlans}
            </span>
          </div>
          <div className="flex justify-between">
            <span>MILESTONE PROGRESS:</span>
            <span className={`font-bold ${isDark ? 'text-white' : 'text-black'}`}>{completionPct}%</span>
          </div>
          <div className="flex justify-between">
            <span>PHASES IN SCOPE:</span>
            <span className={`font-bold ${isDark ? 'text-white' : 'text-black'}`}>{visiblePhases.length} PHASES</span>
          </div>
        </div>
      </div>

      {/* Enterprise Modules Card */}
      <div
        className={`p-3.5 shadow-sm relative tech-border-corners flex-1 flex flex-col min-h-0 border-2 ${
          isDark
            ? 'bg-[#12141a] border-white text-white'
            : 'bg-white border-black text-black'
        }`}
      >
        <TechBorderCorners />
        <div
          className={`text-[10px] font-bold font-mono-tech tracking-widest uppercase mb-2 flex items-center justify-between flex-shrink-0 ${
            isDark ? 'text-gray-300' : 'text-neutral-800'
          }`}
        >
          <span>■ PHASES & MODULES</span>
          <span
            className={`font-condensed font-black text-xs ${
              isDark ? 'text-white' : 'text-black'
            }`}
          >
            {visiblePhases.length} PHASES
          </span>
        </div>

        <nav
          className="space-y-1.5 font-condensed font-extrabold text-sm max-h-[380px] overflow-y-auto pr-1 flex-1"
          aria-label="Phases List"
        >
          {visiblePhases.length === 0 ? (
            <div
              className={`text-xs font-mono-tech py-3 text-center font-bold ${
                isDark ? 'text-gray-400' : 'text-neutral-700'
              }`}
            >
              NO MODULES LOADED
            </div>
          ) : (
            visiblePhases.map((phase) => {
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
                      : isDark
                        ? 'bg-black text-gray-200 hover:text-white border border-neutral-700'
                        : 'bg-black text-gray-200 hover:text-white'
                  }`}
                  aria-selected={isSelected}
                >
                  <div className="flex items-center space-x-2 truncate pr-2">
                    <span className="text-xs shrink-0">▶</span>
                    <span className="truncate">
                      PHASE {phase.number}: {phase.name}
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

      {/* Runtime Health Card */}
      <div
        className={`p-3.5 border-2 relative ${
          isDark
            ? 'bg-[#12141a] text-white border-white'
            : 'bg-[#0b0c10] text-white border-black'
        }`}
      >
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
