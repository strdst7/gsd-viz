import React from 'react';
import type { DiscoveredProject } from '@gsd-viz/shared';
import { useProjectStore } from '../../store/project-store.ts';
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
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isChamfered =
    activeTheme === 'wipeout' ||
    activeTheme === 'wipeout_light' ||
    activeTheme === 'wipeout_dark';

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
      className={`relative transition-all duration-200 border ${
        isActive
          ? 'border-[var(--accent-primary)] shadow-md shadow-[var(--accent-glow)]'
          : 'border-[var(--border-subtle)] hover:border-[var(--text-muted)] hover:shadow-md'
      } bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-[var(--theme-corner-radius,0.5rem)] p-4 flex flex-col justify-between ${className}`}
      style={
        isChamfered
          ? {
              clipPath:
                'polygon(0 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%)',
            }
          : undefined
      }
    >
      {/* Top Banner & Status Chips */}
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center space-x-2 min-w-0">
            <div
              className={`w-7 h-7 flex items-center justify-center font-bold text-xs shrink-0 rounded ${
                isActive
                  ? 'bg-[var(--accent-primary)] text-[var(--bg-canvas)]'
                  : 'bg-[var(--bg-muted)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
              }`}
              style={
                isChamfered
                  ? {
                      clipPath:
                        'polygon(0 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%)',
                    }
                  : undefined
              }
            >
              <FolderGit2 className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base md:text-lg uppercase tracking-wide truncate leading-tight text-[var(--text-primary)]">
                {project.name}
              </h3>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 shrink-0">
            {/* Milestone Chip */}
            <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase border bg-[var(--bg-muted)] text-[var(--text-muted)] border-[var(--border-subtle)]">
              {project.milestone || 'v1.0'}
            </span>
            {/* Status Chip */}
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase border ${
                project.status === 'complete' || project.status === 'completed'
                  ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60'
                  : project.status === 'executing' || project.status === 'in-progress'
                  ? 'bg-cyan-950/60 text-cyan-400 border-cyan-800/60'
                  : 'bg-[var(--bg-muted)] text-[var(--text-muted)] border-[var(--border-subtle)]'
              }`}
            >
              {project.status || 'ACTIVE'}
            </span>
          </div>
        </div>

        {/* Active Indicator Pulse */}
        {isActive && (
          <div className="mb-2.5 flex items-center space-x-1.5 text-[10px] font-mono font-bold text-[var(--accent-primary)] tracking-widest uppercase">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)] animate-pulse" />
            <span>ACTIVE PROTOCOL VESSEL</span>
          </div>
        )}

        {/* Core Value Tagline */}
        {project.coreValue && (
          <p className="text-xs line-clamp-2 mb-2 italic text-[var(--text-muted)]">
            "{project.coreValue}"
          </p>
        )}

        {/* Truncated Filesystem Path */}
        <div
          className="border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-mono truncate mb-3 select-all bg-[var(--bg-muted)] text-[var(--text-muted)] rounded"
          title={project.path}
        >
          {project.path}
        </div>

        {/* Progress Meters */}
        <div className="space-y-1.5 mb-3 p-2.5 border border-[var(--border-subtle)] bg-[var(--bg-muted)]/50 rounded">
          <div className="flex justify-between items-center text-[10px] font-mono font-bold uppercase text-[var(--text-muted)]">
            <span>SECTOR COMPLETION</span>
            <span className="font-extrabold text-[var(--text-primary)]">{percent}%</span>
          </div>
          <DashedProgressBar
            percentage={percent}
            segments={12}
            height={8}
            activeColor="var(--accent-primary)"
            inactiveColor="var(--bg-muted)"
            className="w-full"
          />
          <div className="flex justify-between items-center text-[10px] font-mono pt-1 border-t border-[var(--border-subtle)] text-[var(--text-muted)]">
            <span>
              PHASES: <strong className="text-[var(--text-primary)]">{project.progress?.completedPhases || 0}</strong> /{' '}
              {project.progress?.phases || 0}
            </span>
            <span>
              PLANS: <strong className="text-[var(--text-primary)]">{project.progress?.completedPlans || 0}</strong> /{' '}
              {project.progress?.plans || 0}
            </span>
          </div>
        </div>
      </div>

      {/* Telemetry Footer & Action Button */}
      <div className="pt-2 border-t border-[var(--border-subtle)] mt-2">
        <div className="flex items-center justify-between text-[10px] font-mono mb-2.5 text-[var(--text-muted)]">
          <div className="flex items-center space-x-1 truncate" title={project.currentPhase}>
            <Activity className="w-3 h-3 text-[var(--accent-primary)] shrink-0" />
            <span className="truncate">
              {project.currentPhase ? `PHASE: ${project.currentPhase}` : 'SECTOR STABLE'}
            </span>
          </div>
          <div className="flex items-center space-x-1 shrink-0 text-[var(--text-muted)]">
            <Clock className="w-3 h-3" />
            <span>{formatRelativeTime(project.lastActivity)}</span>
          </div>
        </div>

        {/* Action Button */}
        {isActive ? (
          <div className="w-full py-2 px-3 text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 cursor-not-allowed bg-[var(--bg-muted)] text-[var(--text-muted)] border border-[var(--border-subtle)] rounded">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>ACTIVE REPO</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleActivate}
            disabled={isSwitching}
            className="w-full py-2 px-3 text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center space-x-2 transition-all cursor-pointer rounded bg-[var(--accent-primary)] text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-50"
          >
            <span>DEPLOY / ACTIVATE</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
