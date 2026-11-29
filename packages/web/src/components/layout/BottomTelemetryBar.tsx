import React from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import {
  toggleSound,
  isSoundEnabled,
  playTelemetrySound,
} from '../wipeout/telemetry-sound.ts';
import { Radio, SkipBack, SkipForward, Play, Pause } from 'lucide-react';
import { HealthBadge } from '../health/HealthBadge.tsx';
import { MechanicalToggle, HudFrame } from '../ui/morph/index.ts';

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
  const [soundOn, setSoundOn] = React.useState(() => isSoundEnabled());

  const isConnected = connectionState === 'connected';

  const handleToggleSound = (next: boolean) => {
    toggleSound();
    setSoundOn(next);
  };

  return (
    <footer
      role="contentinfo"
      aria-label="Universal Bottom Telemetry Bar"
      className={`w-full h-10 min-h-[40px] max-h-10 px-4 z-30 select-none text-xs border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] font-mono transition-colors flex items-center ${className}`}
    >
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

        {/* Center / Right Hotkeys & Quick Actions */}
        <div className="flex items-center space-x-4 text-[11px]">
          {/* Timeline Scrubber Tracer Controls */}
          <div
            className="flex items-center space-x-1 px-1.5 py-0.5 bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[10px]"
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
            <span className="text-[10px] font-mono px-1 text-[var(--accent-primary)] font-semibold">
              {activeCommitHash ? activeCommitHash.slice(0, 7) : 'HEAD'}
            </span>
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
              <span>Plan HUD</span>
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
    </footer>
  );
};
