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

  // Speed class / metric scores based on plan complexity & wave
  const waveNum = activePlan?.wave || 1;
  const speedClassScore = Math.min(99, 65 + waveNum * 7 + (activePlan?.tasks?.length || 0) * 2);
  const stabilityScore = effectiveStatus === 'completed' ? 98 : effectiveStatus === 'in-progress' ? 84 : 72;
  const throughputScore = Math.min(99, 45 + taskCompletionPct / 2);
  const integrityScore = effectiveStatus === 'blocked' ? 52 : effectiveStatus === 'pending' ? 68 : 92;

  // Team codename / livery assignment
  const teamLiveries = [
    'FEISAR AERO-SPACE',
    'AG SYSTEMS TOKYO',
    'AURICOM RESEARCH',
    'QIREX-RD HYPERDRIVE',
    'PIRANHA ADVANCED',
    'ASSEGAI DEVELOPMENTS',
  ];
  const liveryIndex = Math.abs((activePlan?.id || '01').split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) % teamLiveries.length;
  const teamLivery = teamLiveries[liveryIndex];

  // Dynamic ship accent colors
  const shipColors = [
    { hull: '#facc15', canopy: '#38bdf8', stripe: '#ff001e', glow: '#00d4ff' }, // FEISAR Yellow
    { hull: '#ff001e', canopy: '#ffffff', stripe: '#111111', glow: '#ff3344' }, // AG Red
    { hull: '#ffffff', canopy: '#0055ff', stripe: '#ff001e', glow: '#00aaff' }, // Auricom
    { hull: '#991b1b', canopy: '#fbbf24', stripe: '#ffffff', glow: '#ef4444' }, // Qirex Purple/Red
  ];
  const shipColor = shipColors[liveryIndex % shipColors.length];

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
      {/* Primary Vessel Detail Card */}
      <div className="bg-white border-2 border-black p-4 relative shadow-sm">
        {/* Header Tag */}
        <div className="flex items-center justify-between border-b-2 border-black pb-2 mb-3">
          <div>
            <div className="text-[9px] font-bold font-mono-tech uppercase text-gray-500">
              ■ VESSEL TELEMETRY HUD
            </div>
            <h3
              id="side-vessel-title"
              className="text-2xl font-black font-condensed tracking-tight truncate max-w-[220px]"
              title={activePlan ? `${activePlan.id}: ${activePlan.objective || activePlan.id}` : 'NO VESSEL SELECTED'}
            >
              {activePlan ? `${activePlan.id}` : 'STANDBY // IDLE'}
            </h3>
          </div>
          {/* Hex / Number badge */}
          <div className="flex items-center space-x-1">
            <div className="w-8 h-8 bg-black text-white flex items-center justify-center font-bold font-condensed text-sm rounded-sm">
              {activePlan?.id.replace(/^[0-9]+-/, '') || '00'}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 border border-gray-300 hover:border-black flex items-center justify-center text-xs font-mono-tech hover:bg-black hover:text-white transition-colors"
                title="Close HUD Panel"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Craft Graphic / Vector Wireframe HUD Display */}
        <div className="hud-brackets bg-gray-50 border border-gray-300 rounded p-4 relative flex flex-col items-center justify-center min-h-[190px] overflow-hidden">
          <HudBrackets bracketSize={8} bracketWidth={2} />

          {/* Background Grid Coordinate Display */}
          <div className="absolute inset-0 tech-grid-bg opacity-70 pointer-events-none" />

          {/* Target Crosshairs / Technical Annotations */}
          <div className="absolute top-2 left-2 text-[9px] font-mono-tech text-gray-500 z-10">
            LOC: WAVE {waveNum} // SEC: {activePhase?.number || 1}
            <br />
            STATUS: {effectiveStatus.toUpperCase()}
          </div>
          <div className="absolute top-2 right-2 text-[9px] font-mono-tech text-[#ff001e] font-bold z-10">
            RADAR LOCK [ON]
          </div>

          {/* Dynamic SVG of Wipeout Speed Ship */}
          <div
            className="relative z-10 w-full flex items-center justify-center py-2 transition-transform duration-300 hover:scale-105"
            id="ship-vector-container"
          >
            <svg
              id="vessel-svg"
              className="w-52 h-28 drop-shadow-md"
              viewBox="0 0 260 120"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="Vessel Wireframe Graphic"
            >
              {/* Futuristic Hover Racer Hull */}
              <polygon
                points="20,60 140,25 240,55 180,68 140,95"
                fill={shipColor.hull}
                stroke="#111"
                strokeWidth="2.5"
              />
              <polygon
                points="140,25 240,55 180,68 140,50"
                fill="#eab308"
                stroke="#111"
                strokeWidth="1.5"
              />
              <polygon
                points="20,60 140,50 180,68 140,95"
                fill="#ca8a04"
                stroke="#111"
                strokeWidth="1.5"
              />
              {/* Cockpit Canopy */}
              <polygon
                points="120,48 160,52 140,65 110,60"
                fill="#0f172a"
                stroke={shipColor.canopy}
                strokeWidth="1.5"
              />
              {/* Aerodynamic Winglets */}
              <polygon points="35,45 80,30 65,58" fill="#111" />
              <polygon points="35,75 80,90 65,62" fill="#111" />
              {/* Racing Decal / Electric Stripes */}
              <line
                x1="80"
                y1="52"
                x2="160"
                y2="52"
                stroke={shipColor.stripe}
                strokeWidth="3"
              />
              {/* Jet Exhaust Glow */}
              <ellipse
                cx="20"
                cy="60"
                rx="6"
                ry="12"
                fill={shipColor.glow}
                className="animate-pulse"
              />
              <line
                x1="12"
                y1="60"
                x2="2"
                y2="60"
                stroke={shipColor.glow}
                strokeWidth="3"
                strokeDasharray="2 2"
              />
            </svg>
          </div>

          {/* Livery & Team Badge */}
          <div className="mt-2 w-full flex items-center justify-between text-xs font-mono-tech border-t border-gray-200 pt-1.5 z-10">
            <span className="text-gray-500">TEAM CODENAME:</span>
            <span id="side-team-name" className="font-extrabold text-black font-condensed text-sm">
              {teamLivery}
            </span>
          </div>
        </div>

        {/* Performance Statistics Gauges (SPEED, HANDLING, THROUGHPUT, INTEGRITY) */}
        <div className="mt-4 space-y-3">
          <div className="text-[10px] font-bold font-mono-tech uppercase text-gray-500">
            ■ SYSTEM SPECIFICATIONS & METRICS
          </div>

          {/* Speed */}
          <div>
            <div className="flex justify-between text-xs font-extrabold font-condensed tracking-wider">
              <span>▶ SPEED CLASS</span>
              <span id="stat-val-speed" className="font-mono-tech text-gray-800">
                0{speedClassScore}
              </span>
            </div>
            <div className="stat-bar-container mt-1 h-2 bg-gray-200 border border-gray-300 rounded-sm overflow-hidden">
              <div
                id="stat-bar-speed"
                className="stat-bar-fill red h-full bg-[#ff001e] transition-all duration-300"
                style={{ width: `${speedClassScore}%` }}
              />
            </div>
          </div>

          {/* Handling */}
          <div>
            <div className="flex justify-between text-xs font-extrabold font-condensed tracking-wider">
              <span>▶ STABILITY & HANDLING</span>
              <span id="stat-val-handling" className="font-mono-tech text-gray-800">
                0{stabilityScore}
              </span>
            </div>
            <div className="stat-bar-container mt-1 h-2 bg-gray-200 border border-gray-300 rounded-sm overflow-hidden">
              <div
                id="stat-bar-handling"
                className="stat-bar-fill h-full bg-black transition-all duration-300"
                style={{ width: `${stabilityScore}%` }}
              />
            </div>
          </div>

          {/* Throughput */}
          <div>
            <div className="flex justify-between text-xs font-extrabold font-condensed tracking-wider">
              <span>▶ NODE THROUGHPUT / IOPS</span>
              <span id="stat-val-power" className="font-mono-tech text-gray-800">
                0{Math.round(throughputScore)}
              </span>
            </div>
            <div className="stat-bar-container mt-1 h-2 bg-gray-200 border border-gray-300 rounded-sm overflow-hidden">
              <div
                id="stat-bar-power"
                className="stat-bar-fill h-full bg-[#0b1b2d] transition-all duration-300"
                style={{ width: `${throughputScore}%` }}
              />
            </div>
          </div>

          {/* Shield / Health */}
          <div>
            <div className="flex justify-between text-xs font-extrabold font-condensed tracking-wider">
              <span>▶ CLUSTER INTEGRITY (SHIELD)</span>
              <span id="stat-val-health" className="font-mono-tech text-gray-800">
                0{integrityScore}
              </span>
            </div>
            <div className="stat-bar-container mt-1 h-2 bg-gray-200 border border-gray-300 rounded-sm overflow-hidden">
              <div
                id="stat-bar-health"
                className="stat-bar-fill h-full bg-[#0d8744] transition-all duration-300"
                style={{ width: `${integrityScore}%` }}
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
            <span>ENGAGE BOOST</span>
            <span className="text-xs text-[#ff001e]">▲</span>
          </WipeoutCutBox>
          <WipeoutCutBox
            as="button"
            cutCorner="bottom-right"
            onClick={handleInspectDiagnostics}
            className="bg-[#e2e6eb] hover:bg-gray-300 text-black py-2 px-3 flex items-center justify-center space-x-1.5 transition-colors border border-gray-400 cursor-pointer"
            title="Inspect AST & Diagnostics"
          >
            <span>DIAGNOSTICS</span>
            <span className="text-xs">⊞</span>
          </WipeoutCutBox>
        </div>
      </div>

      {/* Wipeout 2048 Campaign Node Card (Secondary Side Directive) */}
      <div className="bg-[#0b1b2d] text-white p-4 border-2 border-black rounded-sm relative overflow-hidden tech-border-corners">
        <TechBorderCorners />
        <div className="flex items-center justify-between text-[10px] font-mono-tech text-cyan-400 mb-2">
          <span>■ 2048 EVENT DIRECTIVE</span>
          <span className="text-amber-300 font-bold">WAVE {waveNum} GOAL</span>
        </div>

        <div className="flex items-start justify-between">
          <div>
            <div className="font-condensed font-black text-xl tracking-tight text-white uppercase">
              {activePlan?.objective || activePlan?.id || 'GLOBAL EVENT DIRECTIVE'}
            </div>
            <div className="text-xs font-mono-tech text-gray-300 mt-0.5">
              TASKS: {completedTasks}/{taskCount} // EST: {taskCompletionPct}% MET
            </div>
          </div>
          {/* Hexagon / Icon Indicator */}
          <div className="w-8 h-8 rounded bg-cyan-500/20 border border-cyan-400 flex items-center justify-center text-cyan-300 font-bold text-xs">
            W{waveNum}
          </div>
        </div>

        <div className="mt-3 pt-2 border-t border-cyan-900/60 flex items-center justify-between text-[11px] font-mono-tech text-gray-400">
          <span>TARGET: COMPLETE WAVE</span>
          <span className="text-emerald-400 font-bold">CLEARANCE: GRANTED</span>
        </div>
      </div>
    </aside>
  );
};
