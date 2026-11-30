import React, { useState } from 'react';
import { useProjectStore, useIsTimeTraveling } from '../../store/project-store.ts';
import { useTelemetryStore, computeContextSaturation } from '../../store/telemetry-store.ts';
import {
  toggleSound,
  isSoundEnabled,
  playTelemetrySound,
} from '../wipeout/telemetry-sound.ts';
import { Radio, SkipBack, SkipForward, Play, Pause, History, Activity, AlertTriangle } from 'lucide-react';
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

  // Agent Telemetry state integration
  const isDrawerOpen = useTelemetryStore((s) => s.isDrawerOpen);
  const toggleDrawer = useTelemetryStore((s) => s.toggleDrawer);
  const runs = useTelemetryStore((s) => s.runs);
  const selectedRunId = useTelemetryStore((s) => s.selectedRunId);
  const activeRunDetail = useTelemetryStore((s) => s.activeRunDetail);

  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [isTransportOpen, setIsTransportOpen] = useState(false);

  const isConnected = connectionState === 'connected';

  const handleToggleSound = (next: boolean) => {
    toggleSound();
    setSoundOn(next);
  };

  // Resolve active run info for saturation warning and cost badge
  const activeRun = runs.find((r) => r.runId === selectedRunId) || activeRunDetail;
  const promptTokens = activeRunDetail?.totalTokens.prompt || 0;
  const modelName = activeRunDetail?.modelsUsed[0] || (activeRun?.modelsUsed && activeRun.modelsUsed[0]);
  const saturationInfo = computeContextSaturation(promptTokens, modelName);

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
            {/* Context Saturation Warning Pill (if saturation > 70%) */}
            {activeRunDetail && saturationInfo.isWarning && (
              <button
                type="button"
                onClick={() => {
                  playTelemetrySound('click');
                  toggleDrawer(true);
                }}
                style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                className="flex items-center space-x-1 px-2 py-0.5 bg-rose-500/20 border border-rose-500/40 text-rose-300 font-mono text-[10px] animate-pulse cursor-pointer"
                title={`Context Saturation Warning: ${saturationInfo.saturationPercentage}% - Click to inspect`}
                data-testid="bottom-bar-saturation-warning"
              >
                <AlertTriangle className="h-3 w-3 text-rose-400" />
                <span className="font-bold">{saturationInfo.saturationPercentage}% CTX</span>
              </button>
            )}

            {/* Agent Telemetry Station Quick Toggle Button */}
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                toggleDrawer();
              }}
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className={`flex items-center space-x-1.5 px-2 py-0.5 border text-[10px] font-mono transition-colors cursor-pointer ${
                isDrawerOpen
                  ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)] font-bold'
                  : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              title="Toggle Agent Telemetry Station Drawer"
              data-testid="toggle-agent-telemetry-btn"
            >
              <Activity className="h-3 w-3" />
              <span>Agents</span>
              {activeRun && (
                <span className="text-[9px] opacity-80 px-1 py-0.2 bg-black/20"
                  style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                >
                  ${(activeRun.totalCostUsd || (activeRun.totalCostMicroCents ? activeRun.totalCostMicroCents / 100_000_000 : 0)).toFixed(3)}
                </span>
              )}
            </button>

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
