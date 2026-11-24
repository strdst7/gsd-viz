import React from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import {
  toggleSound,
  isSoundEnabled,
  playTelemetrySound,
} from '../wipeout/telemetry-sound.ts';
import { Volume2, VolumeX, Radio, ShieldCheck } from 'lucide-react';
import { HealthBadge } from '../health/HealthBadge.tsx';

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
  const [soundOn, setSoundOn] = React.useState(() => isSoundEnabled());

  const isGeometric =
    activeTheme === 'wipeout' ||
    activeTheme === 'wipeout_light' ||
    activeTheme === 'wipeout_dark';

  const isConnected = connectionState === 'connected';

  const handleToggleSound = () => {
    const next = toggleSound();
    setSoundOn(next);
    if (next) {
      playTelemetrySound('nav');
    }
  };

  return (
    <footer
      role="contentinfo"
      aria-label="Universal Bottom Telemetry Bar"
      className={`w-full h-10 min-h-[40px] max-h-10 px-4 z-30 select-none text-xs border-t transition-colors flex items-center ${
        isGeometric
          ? activeTheme === 'wipeout_dark'
            ? 'bg-[#12141a] border-white/20 text-white font-mono'
            : 'bg-white border-black/20 text-black font-mono'
          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)] font-mono'
      } ${className}`}
    >
      <div className="max-w-[1720px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        {/* Left Telemetry Cluster: SSE Stream Status & Latency */}
        <div className="flex items-center space-x-3 text-[11px]">
          <div className="flex items-center space-x-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
              }`}
            />
            <span className="font-semibold uppercase tracking-wider">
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
        </div>

        {/* Center / Right Hotkeys & Quick Actions */}
        <div className="flex items-center space-x-4 text-[11px]">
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
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[10px] font-mono">
                Tab
              </kbd>
              <span>Plan HUD</span>
            </button>
          )}

          {/* Search Shortcut Hint */}
          <div className="hidden sm:flex items-center space-x-1">
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[10px] font-mono">
              /
            </kbd>
            <span>Palette</span>
          </div>

          <span className="opacity-30">|</span>

          {/* Audio Synthesizer Toggle */}
          <button
            type="button"
            onClick={handleToggleSound}
            className="flex items-center space-x-1 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            title="Toggle Audio Synthesizer ([M])"
          >
            {soundOn ? (
              <>
                <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                <span className="text-emerald-500 font-semibold">AUDIO ON</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5 opacity-50" />
                <span className="opacity-70">MUTED</span>
              </>
            )}
            <kbd className="hidden sm:inline-block px-1 py-0.2 rounded bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[9px] font-mono ml-0.5">
              M
            </kbd>
          </button>
        </div>
      </div>
    </footer>
  );
};
