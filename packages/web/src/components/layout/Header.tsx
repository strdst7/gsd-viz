import React, { useState } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { Activity, FolderGit2, Search, Bell } from 'lucide-react';
import { ThemeSelector } from '../theme/ThemeSelector.tsx';
import { ModeToggle } from '../mode/ModeToggle.tsx';
import { AlertsCenter } from '../alerts/AlertsCenter.tsx';

interface HeaderProps {
  onOpenPalette?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenPalette }) => {
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const connectionState = useProjectStore((s) => s.connectionState);
  const activeAlerts = useProjectStore((s) => s.activeAlerts);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);

  // Determine alert badge status
  const hasCritical = activeAlerts.some((a) => a.severity === 'critical');
  const alertCount = activeAlerts.length;

  // Sanitize path if sensitive (per STRIDE T-01-07 mitigation)
  const displayPath = React.useMemo(() => {
    if (!projectSnapshot?.workspaceRoot) return 'workspace';
    const root = projectSnapshot.workspaceRoot;
    // Hide user home paths or lengthy prefixes cleanly if needed
    const normalized = root.replace(/\\/g, '/');
    const segments = normalized.split('/');
    if (segments.length > 3) {
      return '.../' + segments.slice(-2).join('/');
    }
    return root;
  }, [projectSnapshot?.workspaceRoot]);

  return (
    <header className="relative z-40 h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur px-4 flex items-center justify-between select-none transition-colors duration-150">
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-[var(--bg-canvas)] font-bold shadow-md shadow-[var(--accent-glow)]">
            G
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-sm tracking-tight text-[var(--text-primary)] flex items-center gap-1.5">
              gsd-viz
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-[var(--bg-muted)] text-[var(--accent-primary)] border border-[var(--border-subtle)]">
                preview
              </span>
            </span>
            <span className="text-xs text-[var(--text-muted)] font-medium">
              {projectSnapshot?.projectName || 'Planning Visualizer'}
            </span>
          </div>
        </div>

        <div className="hidden md:flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)] font-mono">
          <FolderGit2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          <span title={projectSnapshot?.workspaceRoot}>{displayPath}</span>
        </div>
      </div>

      {/* Center Search Trigger Button */}
      <div className="flex-1 max-w-md mx-4 hidden sm:block">
        <button
          onClick={onOpenPalette}
          type="button"
          className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-[var(--bg-muted)] hover:opacity-90 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all shadow-inner cursor-pointer"
        >
          <div className="flex items-center space-x-2">
            <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span>Search phases, plans, requirements...</span>
          </div>
          <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-surface)] rounded border border-[var(--border-subtle)]">
            ⌘K
          </kbd>
        </button>
      </div>

      <div className="flex items-center space-x-3">
        {/* Dual UX Mode Toggle (Operate vs Read) */}
        <ModeToggle />

        {/* Swappable Visual Theme Selector Dropdown */}
        <ThemeSelector />

        {/* Alert Bell Notification Center Trigger */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsAlertsOpen((prev) => !prev)}
            className={`relative p-2 rounded-lg border transition-all cursor-pointer ${
              isAlertsOpen
                ? 'bg-[var(--bg-muted)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-muted)] hover:border-[var(--text-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            title="Notification Center (Alerts & Anomalies)"
          >
            <Bell className="h-4 w-4" />
            {alertCount > 0 && (
              <span
                className={`absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-mono font-bold text-white shadow-md ${
                  hasCritical ? 'bg-rose-500 animate-pulse' : 'bg-amber-500 text-black'
                }`}
              >
                {alertCount}
              </span>
            )}
          </button>

          {/* Slide-over / Dropdown Alerts Center */}
          <AlertsCenter
            isOpen={isAlertsOpen}
            onClose={() => setIsAlertsOpen(false)}
          />
        </div>

        {/* Real-time pulsing SSE connection status badge */}
        <div
          className={`flex items-center space-x-2 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
            connectionState === 'connected'
              ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/50'
              : connectionState === 'reconnecting'
              ? 'bg-amber-950/40 text-amber-400 border-amber-800/50'
              : 'bg-rose-950/40 text-rose-400 border-rose-800/50'
          }`}
        >
          <span className="relative flex h-2 w-2">
            {connectionState === 'connected' && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            )}
            {connectionState === 'reconnecting' && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            )}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                connectionState === 'connected'
                  ? 'bg-emerald-500'
                  : connectionState === 'reconnecting'
                  ? 'bg-amber-500'
                  : 'bg-rose-500'
              }`}
            ></span>
          </span>
          <span className="capitalize flex items-center gap-1">
            <Activity className="h-3 w-3" />
            {connectionState === 'connected'
              ? 'Live Stream'
              : connectionState === 'reconnecting'
              ? 'Reconnecting'
              : 'Offline'}
          </span>
        </div>
      </div>
    </header>
  );
};

