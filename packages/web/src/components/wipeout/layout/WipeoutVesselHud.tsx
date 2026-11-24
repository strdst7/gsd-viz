import React from 'react';
import type { Plan } from '@gsd-viz/shared';
import { useProjectStore } from '../../../store/project-store.ts';
import { playTelemetrySound } from '../telemetry-sound.ts';
import { WipeoutCutBox } from '../WipeoutCutBox.tsx';
import { HudBrackets } from '../HudBrackets.tsx';
import { TechBorderCorners } from '../TechBorderCorners.tsx';
import { getPlanDocumentPath } from '../../../utils/plan-path.ts';

export interface WipeoutVesselHudProps {
  selectedPlanId?: string | null;
  onSelectPlan?: (planId: string) => void;
  onClose?: () => void;
  className?: string;
}

export const WipeoutVesselHud: React.FC<WipeoutVesselHudProps> = ({
  selectedPlanId: propSelectedPlanId,
  onSelectPlan: _onSelectPlan,
  onClose,
  className = '',
}) => {
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isDark = activeTheme === 'wipeout_dark';
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const openDocument = useProjectStore((s) => s.openDocument);
  const simulatedPlanStatuses = useProjectStore((s) => s.simulatedPlanStatuses);

  // Find active phase
  const activePhase = React.useMemo(() => {
    if (!projectSnapshot?.phases) return null;
    return (
      projectSnapshot.phases.find(
        (p) =>
          p.slug === selectedPhaseId ||
          String(p.number) === selectedPhaseId ||
          p.name === selectedPhaseId
      ) ||
      projectSnapshot.phases[0] ||
      null
    );
  }, [projectSnapshot?.phases, selectedPhaseId]);

  const plans = activePhase?.plans || [];

  // Determine active plan (from prop, or fallback to first plan in phase)
  const activePlan: Plan | null = React.useMemo(() => {
    if (propSelectedPlanId) {
      const match = plans.find(
        (p) =>
          p.id === propSelectedPlanId ||
          p.objective === propSelectedPlanId ||
          p.id.replace(/-PLAN$/, '') === propSelectedPlanId.replace(/-PLAN$/, '')
      );
      if (match) return match;
    }
    return plans[0] || null;
  }, [plans, propSelectedPlanId]);

  const effectiveStatus = activePlan
    ? simulatedPlanStatuses[activePlan.id] || activePlan.status
    : 'planned';

  // Derived metrics for telemetry gauges
  const taskCount = activePlan?.tasks?.length || 0;
  const completedTasks = activePlan?.tasks?.filter((t) => t.status === 'completed').length || 0;
  const taskCompletionPct = taskCount > 0 ? Math.round((completedTasks / taskCount) * 100) : 0;
  const waveNum = activePlan?.wave || 1;

  const handleOpenDoc = () => {
    if (!activePlan || !activePhase) return;
    playTelemetrySound('click');
    const phaseSlug = activePhase.slug || String(activePhase.number);
    const docPath = getPlanDocumentPath(phaseSlug, activePlan.id);
    openDocument(docPath);
  };

  const handleInspectDiagnostics = () => {
    handleOpenDoc();
  };

  return (
    <aside
      className={`w-full lg:w-96 flex-shrink-0 flex flex-col space-y-4 select-none ${className}`}
      role="complementary"
      aria-label="Vessel Telemetry HUD"
    >
      {/* Primary Plan Detail Card */}
      <div
        className={`p-4 relative shadow-sm border-2 ${
          isDark
            ? 'bg-[#12141a] border-white text-white'
            : 'bg-white border-black text-black'
        }`}
      >
        {/* Header Tag */}
        <div
          className={`flex items-center justify-between pb-2 mb-3 border-b-2 ${
            isDark ? 'border-white' : 'border-black'
          }`}
        >
          <div>
            <div
              className={`text-[9px] font-bold font-mono-tech uppercase ${
                isDark ? 'text-gray-300' : 'text-black'
              }`}
            >
              ■ PLAN TELEMETRY HUD
            </div>
            <h3
              id="side-vessel-title"
              className={`text-2xl font-black font-condensed tracking-tight truncate max-w-[220px] ${
                isDark ? 'text-white' : 'text-black'
              }`}
              title={activePlan ? `${activePlan.id}: ${activePlan.objective || activePlan.id}` : 'NO PLAN SELECTED'}
            >
              {activePlan ? `${activePlan.id}` : 'STANDBY // IDLE'}
            </h3>
          </div>
          {/* Hex / Number badge */}
          <div className="flex items-center space-x-1">
            <div
              className={`w-8 h-8 flex items-center justify-center font-bold font-condensed text-sm rounded-sm ${
                isDark ? 'bg-white text-black' : 'bg-black text-white'
              }`}
            >
              {activePlan?.id.replace(/^[0-9]+-/, '') || '00'}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className={`w-8 h-8 border flex items-center justify-center text-xs font-mono-tech transition-colors cursor-pointer ${
                  isDark
                    ? 'border-white text-white hover:bg-white hover:text-black'
                    : 'border-black text-black hover:bg-black hover:text-white'
                }`}
                title="Close HUD Panel"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Plan Vector HUD Display */}
        <div
          className={`hud-brackets border-2 rounded-none p-4 relative flex flex-col items-center justify-center min-h-[190px] overflow-hidden ${
            isDark ? 'bg-[#1a1d26] border-white' : 'bg-neutral-100 border-black'
          }`}
        >
          <HudBrackets bracketSize={8} bracketWidth={2} />

          {/* Background Grid Coordinate Display */}
          <div className="absolute inset-0 tech-grid-bg opacity-70 pointer-events-none" />

          {/* Target Technical Annotations */}
          <div
            className={`absolute top-2 left-2 text-[9px] font-mono-tech font-bold z-10 ${
              isDark ? 'text-white' : 'text-black'
            }`}
          >
            WAVE: {waveNum} // PHASE: {activePhase?.number || 1}
            <br />
            STATUS: {effectiveStatus.toUpperCase()}
          </div>
          <div className="absolute top-2 right-2 text-[9px] font-mono-tech text-[#ff001e] font-bold z-10">
            GSD ACTIVE
          </div>

          {/* Clean Graphic Indicator */}
          <div
            className="relative z-10 w-full flex flex-col items-center justify-center py-2"
            id="ship-vector-container"
          >
            <div
              className={`w-20 h-20 rounded-none flex items-center justify-center shadow-lg border-2 border-[#ff001e] ${
                isDark ? 'bg-black text-white' : 'bg-black text-white'
              }`}
            >
              <svg className="w-12 h-12 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div className="mt-2 text-center">
              <span
                className={`font-condensed font-black text-lg uppercase tracking-wider block ${
                  isDark ? 'text-white' : 'text-black'
                }`}
              >
                {activePlan ? `PLAN ${activePlan.id}` : 'STANDBY'}
              </span>
              <span
                className={`text-[10px] font-mono-tech font-bold uppercase ${
                  isDark ? 'text-gray-300' : 'text-black'
                }`}
              >
                {activePlan?.tasks?.length || 0} TASKS // {activePlan?.requirements?.length || 0} REQS
              </span>
            </div>
          </div>

          {/* Context Badge */}
          <div
            className={`mt-2 w-full flex items-center justify-between text-xs font-mono-tech border-t pt-1.5 z-10 ${
              isDark ? 'border-neutral-700' : 'border-neutral-300'
            }`}
          >
            <span className={`font-bold ${isDark ? 'text-gray-300' : 'text-black'}`}>PHASE CONTEXT:</span>
            <span
              id="side-team-name"
              className={`font-extrabold font-condensed text-sm truncate max-w-[170px] ${
                isDark ? 'text-white' : 'text-black'
              }`}
              title={activePhase?.name || ''}
            >
              PHASE {activePhase?.number}: {activePhase?.name || 'INITIALIZING'}
            </span>
          </div>
        </div>

        {/* Real GSD Plan Performance Specifications */}
        <div className="mt-4 space-y-3">
          <div
            className={`text-[10px] font-bold font-mono-tech uppercase ${
              isDark ? 'text-gray-300' : 'text-black'
            }`}
          >
            ■ PLAN SPECIFICATIONS & METRICS
          </div>

          {/* Task Completion */}
          <div>
            <div
              className={`flex justify-between text-xs font-extrabold font-condensed tracking-wider ${
                isDark ? 'text-white' : 'text-black'
              }`}
            >
              <span>▶ TASK COMPLETION</span>
              <span
                id="stat-val-speed"
                className={`font-mono-tech font-bold ${isDark ? 'text-white' : 'text-black'}`}
              >
                {taskCompletionPct}%
              </span>
            </div>
            <div
              className={`stat-bar-container mt-1 h-2 rounded-none overflow-hidden border ${
                isDark
                  ? 'bg-neutral-800 border-neutral-700'
                  : 'bg-neutral-200 border-neutral-400'
              }`}
            >
              <div
                id="stat-bar-speed"
                className="stat-bar-fill red h-full bg-[#ff001e] transition-all duration-300"
                style={{ width: `${taskCompletionPct}%` }}
              />
            </div>
          </div>

          {/* Verification Status */}
          <div>
            <div
              className={`flex justify-between text-xs font-extrabold font-condensed tracking-wider ${
                isDark ? 'text-white' : 'text-black'
              }`}
            >
              <span>▶ VERIFICATION STATE</span>
              <span
                id="stat-val-handling"
                className={`font-mono-tech font-bold uppercase ${
                  isDark ? 'text-white' : 'text-black'
                }`}
              >
                {effectiveStatus}
              </span>
            </div>
            <div
              className={`stat-bar-container mt-1 h-2 rounded-none overflow-hidden border ${
                isDark
                  ? 'bg-neutral-800 border-neutral-700'
                  : 'bg-neutral-200 border-neutral-400'
              }`}
            >
              <div
                id="stat-bar-handling"
                className={`stat-bar-fill h-full transition-all duration-300 ${
                  isDark ? 'bg-white' : 'bg-black'
                }`}
                style={{ width: effectiveStatus === 'completed' ? '100%' : effectiveStatus === 'in-progress' ? '50%' : '15%' }}
              />
            </div>
          </div>

          {/* Wave Index */}
          <div>
            <div
              className={`flex justify-between text-xs font-extrabold font-condensed tracking-wider ${
                isDark ? 'text-white' : 'text-black'
              }`}
            >
              <span>▶ EXECUTION WAVE</span>
              <span
                id="stat-val-power"
                className={`font-mono-tech font-bold ${isDark ? 'text-white' : 'text-black'}`}
              >
                WAVE 0{waveNum}
              </span>
            </div>
            <div
              className={`stat-bar-container mt-1 h-2 rounded-none overflow-hidden border ${
                isDark
                  ? 'bg-neutral-800 border-neutral-700'
                  : 'bg-neutral-200 border-neutral-400'
              }`}
            >
              <div
                id="stat-bar-power"
                className="stat-bar-fill h-full bg-[#ff001e] transition-all duration-300"
                style={{ width: `${Math.min(100, waveNum * 25)}%` }}
              />
            </div>
          </div>

          {/* Requirements Met */}
          <div>
            <div
              className={`flex justify-between text-xs font-extrabold font-condensed tracking-wider ${
                isDark ? 'text-white' : 'text-black'
              }`}
            >
              <span>▶ REQUIREMENTS LINKED</span>
              <span
                id="stat-val-health"
                className={`font-mono-tech font-bold ${isDark ? 'text-white' : 'text-black'}`}
              >
                {activePlan?.requirements?.length || 0} REQS
              </span>
            </div>
            <div
              className={`stat-bar-container mt-1 h-2 rounded-none overflow-hidden border ${
                isDark
                  ? 'bg-neutral-800 border-neutral-700'
                  : 'bg-neutral-200 border-neutral-400'
              }`}
            >
              <div
                id="stat-bar-health"
                className="stat-bar-fill h-full bg-[#0d8744] transition-all duration-300"
                style={{ width: `${Math.min(100, (activePlan?.requirements?.length || 1) * 33)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Action Command Buttons */}
        <div className="mt-5 grid grid-cols-2 gap-2 font-condensed font-bold text-sm">
          <WipeoutCutBox
            as="button"
            cutCorner="bottom-right"
            onClick={handleOpenDoc}
            className="bg-black hover:bg-neutral-800 text-white py-2 px-3 flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
            title="Open Plan Document Markdown"
          >
            <span>VIEW PLAN DOC</span>
            <span className="text-xs text-[#ff001e]">▲</span>
          </WipeoutCutBox>
          <WipeoutCutBox
            as="button"
            cutCorner="bottom-right"
            onClick={handleInspectDiagnostics}
            className={`py-2 px-3 flex items-center justify-center space-x-1.5 transition-colors border-2 cursor-pointer font-bold ${
              isDark
                ? 'bg-neutral-800 hover:bg-neutral-700 text-white border-white'
                : 'bg-neutral-200 hover:bg-neutral-300 text-black border-black'
            }`}
            title="Inspect AST & Diagnostics"
          >
            <span>DIAGNOSTICS</span>
            <span className="text-xs">⊞</span>
          </WipeoutCutBox>
        </div>
      </div>

      {/* Plan Objective Directive Card */}
      <div
        className={`p-4 border-2 rounded-none relative tech-border-corners flex flex-col space-y-2 shadow-sm ${
          isDark
            ? 'bg-[#12141a] text-white border-white'
            : 'bg-white text-black border-black'
        }`}
      >
        <TechBorderCorners />
        <div className="flex items-center justify-between text-[10px] font-mono-tech text-[#ff001e] font-bold flex-shrink-0">
          <span>■ PLAN OBJECTIVE & DIRECTIVE</span>
          <span
            className={`px-1.5 py-0.5 border font-bold ${
              isDark
                ? 'text-white bg-[#1a1d26] border-white'
                : 'text-black bg-neutral-100 border-black'
            }`}
          >
            WAVE {waveNum} GOAL
          </span>
        </div>

        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div
              className={`font-condensed font-black text-lg tracking-tight uppercase break-words leading-tight ${
                isDark ? 'text-white' : 'text-black'
              }`}
            >
              {activePlan?.objective || activePlan?.id || 'NO ACTIVE OBJECTIVE'}
            </div>
            <div
              className={`text-xs font-mono-tech font-bold mt-1 ${
                isDark ? 'text-gray-300' : 'text-black'
              }`}
            >
              TASKS: {completedTasks}/{taskCount} // MET: {taskCompletionPct}%
            </div>
          </div>
          {/* Hexagon / Icon Indicator */}
          <div
            className={`w-8 h-8 flex items-center justify-center font-bold text-xs font-mono-tech flex-shrink-0 ${
              isDark ? 'bg-white text-black' : 'bg-black text-white'
            }`}
          >
            W{waveNum}
          </div>
        </div>

        <div
          className={`mt-2 pt-2 border-t flex items-center justify-between text-[11px] font-mono-tech font-bold flex-shrink-0 ${
            isDark ? 'border-neutral-700 text-gray-300' : 'border-neutral-300 text-black'
          }`}
        >
          <span>TARGET: COMPLETE WAVE</span>
          <span className="text-[#ff001e] font-bold">STATUS: {effectiveStatus.toUpperCase()}</span>
        </div>
      </div>
    </aside>
  );
};
