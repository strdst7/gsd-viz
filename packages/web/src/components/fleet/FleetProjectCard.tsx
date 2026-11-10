import React from 'react';
import type { DiscoveredProject } from '@gsd-viz/shared';
import { useProjectStore } from '../../store/project-store.ts';
import { WipeoutCutBox } from '../wipeout/WipeoutCutBox.tsx';
import { DashedProgressBar } from '../wipeout/DashedProgressBar.tsx';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import { FolderGit2, CheckCircle2, ArrowRight, Activity, Clock } from 'lucide-react';

export interface FleetProjectCardProps {
  project: DiscoveredProject;
  className?: string;
}

function normalizePath(p: string | null | undefined): string {
  if (!p) return '';
  return p.replace(/\\/g, '/').toLowerCase().replace(/\/+$/, '');
}

function formatRelativeTime(dateStr?: string): string {
  if (!dateStr) return 'NO RECENT TELEMETRY';
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    if (isNaN(diffMs) || diffMs < 0) return dateStr;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return 'JUST NOW';
    if (diffMins < 60) return `${diffMins}M AGO`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}H AGO`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}D AGO`;
  } catch {
    return dateStr;
  }
}

export const FleetProjectCard: React.FC<FleetProjectCardProps> = ({
  project,
  className = '',
}) => {
  const activeProjectRoot = useProjectStore((s) => s.activeProjectRoot);
  const isSwitching = useProjectStore((s) => s.isSwitching);
  const switchActiveProject = useProjectStore((s) => s.switchActiveProject);

  const isActive = normalizePath(project.path) === normalizePath(activeProjectRoot);
  const percent = Math.min(100, Math.max(0, Math.round(project.progress?.percent || 0)));

  const handleActivate = async () => {
    if (isActive || isSwitching) return;
    playTelemetrySound('nav');
    await switchActiveProject(project.path);
  };

  return (
    <div
      className={`relative transition-all duration-200 border-2 ${
        isActive
          ? 'border-[#ff001e] shadow-[0_4px_16px_rgba(255,0,30,0.18)] bg-white'
          : 'border-black hover:border-neutral-800 bg-white hover:shadow-md'
      } p-4 flex flex-col justify-between ${className}`}
      style={{
        clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%)',
      }}
    >
      {/* Top Banner & Status Chips */}
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center space-x-2 min-w-0">
            <div
              className={`w-7 h-7 flex items-center justify-center font-bold text-xs shrink-0 ${
                isActive ? 'bg-[#ff001e] text-white' : 'bg-black text-white'
              }`}
              style={{
                clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%)',
              }}
            >
              <FolderGit2 className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-condensed font-black text-lg md:text-xl uppercase tracking-wider text-black truncate leading-tight">
                {project.name}
              </h3>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 shrink-0">
            {/* Milestone Chip */}
            <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded font-bold uppercase bg-neutral-100 text-neutral-800 border border-neutral-300">
              {project.milestone || 'v1.0'}
            </span>
            {/* Status Chip */}
            <span
              className={`text-[10px] font-mono-tech px-2 py-0.5 rounded font-bold uppercase ${
                project.status === 'complete' || project.status === 'completed'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : project.status === 'executing' || project.status === 'in-progress'
                  ? 'bg-red-100 text-[#ff001e] border border-red-300'
                  : 'bg-neutral-200 text-neutral-700 border border-neutral-400'
              }`}
            >
              {project.status || 'ACTIVE'}
            </span>
          </div>
        </div>

        {/* Active Indicator Pulse */}
        {isActive && (
          <div className="mb-2.5 flex items-center space-x-1.5 text-[10px] font-mono-tech font-bold text-[#ff001e] tracking-widest uppercase">
            <span className="w-2 h-2 rounded-full bg-[#ff001e] animate-pulse" />
            <span>ACTIVE PROTOCOL VESSEL</span>
          </div>
        )}

        {/* Core Value Tagline */}
        {project.coreValue && (
          <p className="text-xs text-neutral-600 line-clamp-2 mb-2 italic">
            "{project.coreValue}"
          </p>
        )}

        {/* Truncated Filesystem Path */}
        <div
          className="bg-neutral-100 border border-neutral-300 px-2.5 py-1 text-[11px] font-mono-tech text-neutral-600 truncate mb-3 select-all"
          title={project.path}
        >
          {project.path}
        </div>

        {/* Progress Meters */}
        <div className="space-y-1.5 mb-3 bg-neutral-50 p-2.5 border border-neutral-200">
          <div className="flex justify-between items-center text-[10px] font-mono-tech font-bold uppercase text-neutral-500">
            <span>SECTOR COMPLETION</span>
            <span className="text-black font-extrabold">{percent}%</span>
          </div>
          <DashedProgressBar percentage={percent} segments={12} height={8} className="w-full" />
          <div className="flex justify-between items-center text-[10px] font-mono-tech text-neutral-600 pt-1 border-t border-neutral-200">
            <span>
              PHASES: <strong>{project.progress?.completedPhases || 0}</strong> /{' '}
              {project.progress?.phases || 0}
            </span>
            <span>
              PLANS: <strong>{project.progress?.completedPlans || 0}</strong> /{' '}
              {project.progress?.plans || 0}
            </span>
          </div>
        </div>
      </div>

      {/* Telemetry Footer & Action Button */}
      <div className="pt-2 border-t border-neutral-200 mt-2">
        <div className="flex items-center justify-between text-[10px] font-mono-tech text-neutral-500 mb-2.5">
          <div className="flex items-center space-x-1 truncate" title={project.currentPhase}>
            <Activity className="w-3 h-3 text-[#ff001e] shrink-0" />
            <span className="truncate">
              {project.currentPhase ? `PHASE: ${project.currentPhase}` : 'SECTOR STABLE'}
            </span>
          </div>
          <div className="flex items-center space-x-1 shrink-0">
            <Clock className="w-3 h-3 text-neutral-400" />
            <span>{formatRelativeTime(project.lastActivity)}</span>
          </div>
        </div>

        {/* Action Button */}
        {isActive ? (
          <div className="w-full py-2 px-3 bg-neutral-200 text-neutral-600 text-xs font-mono-tech font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 cursor-not-allowed">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>ACTIVE REPO</span>
          </div>
        ) : (
          <WipeoutCutBox
            as="button"
            variant="default"
            cutSize={8}
            onClick={handleActivate}
            disabled={isSwitching}
            className="w-full py-2 px-3 text-xs font-mono-tech font-bold uppercase tracking-wider flex items-center justify-center space-x-2 transition-all cursor-pointer disabled:opacity-50"
          >
            <span>DEPLOY / ACTIVATE</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </WipeoutCutBox>
        )}
      </div>
    </div>
  );
};
