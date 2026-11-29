import React, { useState } from 'react';
import { useProjectStore, useIsTimeTraveling } from '../../store/project-store.ts';
import {
  toggleSound,
  isSoundEnabled,
  playTelemetrySound,
} from '../wipeout/telemetry-sound.ts';
import { Radio, SkipBack, SkipForward, Play, Pause, History } from 'lucide-react';
import { HealthBadge } from '../health/HealthBadge.tsx';
import { MechanicalToggle, HudFrame } from '../ui/morph/index.ts';
import { TimelineTransportBar } from '../timeline/TimelineTransportBar.tsx';

export interface BottomTelemetryBarProps {
  onToggleHud?: () => void;
  onOpenHealth?: () => void;
  className?: string;
}

export const BottomTelemetryBar: React.FC<BottomTelemetryBarProps> = ({
  onToggleHud,
  onOpenHealth,
  className = '',
}) => {
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const connectionState = useProjectStore((s) => s.connectionState);
  const activeCommitHash = useProjectStore((s) => s.activeCommitHash);
  const isPlaying = useProjectStore((s) => s.isPlaying);
  const stepCommit = useProjectStore((s) => s.stepCommit);
  const togglePlayback = useProjectStore((s) => s.togglePlayback);
  const isTimeTraveling = useIsTimeTraveling();

  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [isTransportOpen, setIsTransportOpen] = useState(false);

  const isConnected = connectionState === 'connected';

  const handleToggleSound = (next: boolean) => {
    toggleSound();
    setSoundOn(next);
  };

  return (
    <footer
      role="contentinfo"
      aria-label="Universal Bottom Telemetry Bar"
      className={`w-full z-30 select-none text-xs border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] font-mono transition-all flex flex-col ${className}`}
    >
      {/* Docked Collapsible Timeline Scrubber Strip */}
      {isTransportOpen && (
        <TimelineTransportBar onClose={() => setIsTransportOpen(false)} />
      )}

      <div className="w-full h-10 min-h-[40px] max-h-10 px-4 flex items-center">
        <div className="max-w-[1720px] w-full mx-auto flex items-center justify-between gap-2">
          {/* Left Telemetry Cluster: SSE Stream Status & Latency with HudFrame corner accent */}
          <HudFrame
            variant="corner-brackets"
            showTicks={false}
            className="flex items-center space-x-3 text-[11px] px-2 py-0.5 border-0 bg-transparent"
          >
            <div className="flex items-center space-x-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                }`}
              />
              <span className="font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                {isConnected ? 'SSE: CONNECTED' : `SSE: ${connectionState.toUpperCase()}`}
              </span>
            </div>

            <span className="opacity-30">|</span>

            <div className="hidden md:flex items-center space-x-1">
              <Radio className="h-3 w-3 opacity-60" />
              <span>PACKETS: REAL-TIME</span>
            </div>

            <span className="opacity-30">|</span>

            <span className="capitalize">{activeTheme.replace('_', ' ')}</span>
          </HudFrame>

          {/* Center / Right Hotkeys, Time Travel Status & Quick Actions */}
          <div className="flex items-center space-x-3 text-[11px]">
            {/* Active Time Travel Glow Indicator Badge */}
            {isTimeTraveling && (
              <button
                type="button"
                onClick={() => {
                  playTelemetrySound('click');
                  setIsTransportOpen((prev) => !prev);
                }}
                style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                className="flex items-center space-x-1.5 px-2 py-0.5 bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 font-mono text-[10px] shadow-[0_0_8px_rgba(6,182,212,0.3)] hover:bg-cyan-500/20 transition-all cursor-pointer"
                title="Time Travel Active — Click to toggle transport HUD"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                <span className="font-semibold uppercase tracking-wider">TIME TRAVEL:</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {activeCommitHash ? activeCommitHash.slice(0, 7) : 'HEAD'}
                </span>
              </button>
            )}

            {/* Timeline Transport Bar Expand/Collapse Toggle */}
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                setIsTransportOpen((prev) => !prev);
              }}
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className={`flex items-center space-x-1 px-1.5 py-0.5 border text-[10px] font-mono transition-colors cursor-pointer ${
                isTransportOpen
                  ? 'bg-[var(--accent-primary)] text-black border-[var(--accent-primary)] font-semibold'
                  : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              title="Toggle Interactive Timeline Scrubber Strip"
            >
              <History className="h-3 w-3" />
              <span className="hidden sm:inline">Timeline</span>
            </button>

            {/* Quick Transport Tracer Controls */}
            <div
              className="hidden lg:flex items-center space-x-1 px-1.5 py-0.5 bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[10px]"
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
            >
              <button
                type="button"
                onClick={() => {
                  playTelemetrySound('click');
                  stepCommit('prev');
                }}
                aria-label="Step Backward"
                className="p-0.5 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                title="Step Backward"
              >
                <SkipBack className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playTelemetrySound('click');
                  togglePlayback();
                }}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="p-0.5 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  playTelemetrySound('click');
                  stepCommit('next');
                }}
                aria-label="Step Forward"
                className="p-0.5 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                title="Step Forward"
              >
                <SkipForward className="h-3 w-3" />
              </button>
            </div>

            {/* Health Station Badge Trigger */}
            {onOpenHealth && (
              <HealthBadge
                onClick={onOpenHealth}
                className="py-0.5 text-[10px]"
              />
            )}

            {/* Plan HUD Drawer Hotkey Button */}
            {onToggleHud && (
              <button
                type="button"
                onClick={() => {
                  playTelemetrySound('click');
                  onToggleHud();
                }}
                className="flex items-center space-x-1 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                title="Toggle Plan HUD Inspector"
              >
                <kbd
                  style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                  className="px-1.5 py-0.5 bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[10px] font-mono"
                >
                  Tab
                </kbd>
                <span className="hidden sm:inline">Plan HUD</span>
              </button>
            )}

            {/* Search Shortcut Hint */}
            <div className="hidden sm:flex items-center space-x-1">
              <kbd
                style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                className="px-1.5 py-0.5 bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[10px] font-mono"
              >
                /
              </kbd>
              <span>Palette</span>
            </div>

            <span className="opacity-30">|</span>

            {/* Audio Synthesizer Toggle with MechanicalToggle */}
            <div className="flex items-center space-x-2">
              <MechanicalToggle
                size="sm"
                checked={soundOn}
                onChange={handleToggleSound}
                label="Audio Synthesizer"
                leftLabel="MUTED"
                rightLabel="AUDIO ON"
                ledColor="emerald"
              />
              <kbd
                style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                className="hidden sm:inline-block px-1 py-0.2 bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[9px] font-mono ml-0.5"
                title="Keyboard Shortcut [M]"
              >
                M
              </kbd>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
