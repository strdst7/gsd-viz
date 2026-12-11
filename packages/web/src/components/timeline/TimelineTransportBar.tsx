import React, { useEffect, useMemo } from 'react';
import { useProjectStore, useIsTimeTraveling } from '../../store/project-store.ts';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import {
  SkipBack,
  SkipForward,
  Play,
  Pause,
  RotateCcw,
  Clock,
  GitCommit,
  X,
} from 'lucide-react';
import { HudFrame } from '../ui/morph/index.ts';

export interface TimelineTransportBarProps {
  onClose?: () => void;
  className?: string;
}

const SPEED_OPTIONS = [0.5, 1.0, 2.0];

export const TimelineTransportBar: React.FC<TimelineTransportBarProps> = ({
  onClose,
  className = '',
}) => {
  const timelineCommits = useProjectStore((s) => s.timelineCommits);
  const activeCommitHash = useProjectStore((s) => s.activeCommitHash);
  const isPlaying = useProjectStore((s) => s.isPlaying);
  const playbackSpeed = useProjectStore((s) => s.playbackSpeed);
  const timelineLoading = useProjectStore((s) => s.timelineLoading);

  const fetchTimelineCommits = useProjectStore((s) => s.fetchTimelineCommits);
  const scrubToCommit = useProjectStore((s) => s.scrubToCommit);
  const stepCommit = useProjectStore((s) => s.stepCommit);
  const togglePlayback = useProjectStore((s) => s.togglePlayback);
  const setPlaybackSpeed = useProjectStore((s) => s.setPlaybackSpeed);
  const setIsScrubbing = useProjectStore((s) => s.setIsScrubbing);
  const exitTimeTravel = useProjectStore((s) => s.exitTimeTravel);

  const isTimeTraveling = useIsTimeTraveling();

  // Load commits on mount if empty
  useEffect(() => {
    if (timelineCommits.length === 0) {
      fetchTimelineCommits();
    }
  }, [timelineCommits.length, fetchTimelineCommits]);

  // Keyboard navigation shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        ((target.tagName === 'INPUT' && target.getAttribute('type') !== 'range') ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        playTelemetrySound('click');
        togglePlayback();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        playTelemetrySound('click');
        stepCommit('prev');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        playTelemetrySound('click');
        stepCommit('next');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        playTelemetrySound('click');
        exitTimeTravel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlayback, stepCommit, exitTimeTravel]);

  // Compute active commit details
  const { currentIndex, activeCommit } = useMemo(() => {
    if (!timelineCommits || timelineCommits.length === 0) {
      return { currentIndex: 0, activeCommit: null };
    }

    if (activeCommitHash === null) {
      const lastIdx = timelineCommits.length - 1;
      return { currentIndex: lastIdx, activeCommit: timelineCommits[lastIdx] };
    }

    const idx = timelineCommits.findIndex((c) => c.hash === activeCommitHash);
    if (idx !== -1) {
      return { currentIndex: idx, activeCommit: timelineCommits[idx] };
    }

    const lastIdx = timelineCommits.length - 1;
    return { currentIndex: lastIdx, activeCommit: timelineCommits[lastIdx] };
  }, [timelineCommits, activeCommitHash]);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newIdx = parseInt(e.target.value, 10);
    const targetCommit = timelineCommits[newIdx];
    if (targetCommit) {
      if (targetCommit.hash === 'working-tree') {
        exitTimeTravel();
      } else {
        scrubToCommit(targetCommit.hash);
      }
    }
  };

  const handleSpeedCycle = () => {
    playTelemetrySound('click');
    const curIdx = SPEED_OPTIONS.indexOf(playbackSpeed);
    const nextIdx = (curIdx + 1) % SPEED_OPTIONS.length;
    setPlaybackSpeed(SPEED_OPTIONS[nextIdx]);
  };

  const formattedDate = useMemo(() => {
    if (!activeCommit?.date) return 'Live Working Tree';
    try {
      const d = new Date(activeCommit.date);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return activeCommit.date;
    }
  }, [activeCommit?.date]);

  return (
    <div
      role="region"
      aria-label="Interactive Timeline Scrubber Transport Bar"
      className={`w-full bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] text-xs font-mono select-none px-4 py-2 text-[var(--text-primary)] transition-all ${className}`}
    >
      <div className="max-w-[1720px] w-full mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Left: Transport HUD Controls & Speed Toggle */}
        <div className="flex items-center space-x-2 w-full md:w-auto justify-between md:justify-start">
          <HudFrame
            variant="corner-brackets"
            showTicks={false}
            className="flex items-center space-x-1.5 px-2 py-1 bg-[var(--bg-muted)] border border-[var(--border-subtle)]"
          >
            {/* Step Backward */}
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                stepCommit('prev');
              }}
              disabled={timelineCommits.length <= 1 || currentIndex <= 0}
              aria-label="Step Backward in Time"
              title="Step Backward (Left Arrow)"
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>

            {/* Play / Pause Toggle */}
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                togglePlayback();
              }}
              disabled={timelineCommits.length <= 1}
              aria-label={isPlaying ? 'Pause Playback' : 'Play Timeline Forward'}
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className={`p-1 transition-colors cursor-pointer ${
                isPlaying
                  ? 'bg-[var(--accent-primary)] text-black font-bold'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>

            {/* Step Forward */}
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                stepCommit('next');
              }}
              disabled={timelineCommits.length <= 1 || currentIndex >= timelineCommits.length - 1}
              aria-label="Step Forward in Time"
              title="Step Forward (Right Arrow)"
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>

            {/* Live Reset */}
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                exitTimeTravel();
              }}
              disabled={!isTimeTraveling}
              aria-label="Return to Live Working Tree"
              title="Reset to Live State (Escape)"
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </HudFrame>

          {/* Speed Pill Toggle */}
          <button
            type="button"
            onClick={handleSpeedCycle}
            aria-label="Toggle Playback Speed"
            title="Cycle Playback Speed (0.5x, 1x, 2x)"
            style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
            className="px-2 py-1 text-[11px] font-mono border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer flex items-center space-x-1"
          >
            <span>SPEED:</span>
            <span className="text-[var(--accent-primary)] font-semibold">{playbackSpeed}x</span>
          </button>
        </div>

        {/* Center: Chronological Slider & Scrub Position */}
        <div className="flex-1 w-full max-w-2xl flex items-center space-x-3 px-2">
          <div className="text-[10px] text-[var(--text-muted)] font-mono whitespace-nowrap hidden sm:block">
            {timelineCommits.length > 0 ? `REV ${currentIndex + 1}/${timelineCommits.length}` : 'REV 0/0'}
          </div>

          <div className="flex-1 relative flex items-center">
            <input
              type="range"
              min={0}
              max={Math.max(0, timelineCommits.length - 1)}
              value={currentIndex}
              disabled={timelineCommits.length <= 1}
              onMouseDown={() => setIsScrubbing(true)}
              onMouseUp={() => setIsScrubbing(false)}
              onTouchStart={() => setIsScrubbing(true)}
              onTouchEnd={() => setIsScrubbing(false)}
              onChange={handleSliderChange}
              aria-label="Chronological Timeline Scrubber Range"
              className="w-full h-1.5 bg-[var(--bg-muted)] accent-[var(--accent-primary)] cursor-pointer disabled:opacity-40"
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
            />
            {timelineLoading && (
              <span className="absolute right-0 -top-4 text-[9px] text-[var(--accent-primary)] animate-pulse">
                SYNCING...
              </span>
            )}
          </div>

          <div className="flex items-center space-x-1 text-[10px] text-[var(--text-muted)] whitespace-nowrap">
            <Clock className="h-3 w-3 opacity-60" />
            <span>{formattedDate}</span>
          </div>
        </div>

        {/* Right: Commit Telemetry Readout & Domain State Badge */}
        <div className="flex items-center space-x-2.5 w-full md:w-auto justify-between md:justify-end">
          {/* 3-State Domain Badge */}
          {activeCommit?.stateType === 'DIRTY_WORKING_TREE' || activeCommitHash === 'working-tree' ? (
            <span
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className="px-2 py-0.5 text-[10px] uppercase font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center space-x-1"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span>DIRTY</span>
            </span>
          ) : isTimeTraveling ? (
            <span
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className="px-2 py-0.5 text-[10px] uppercase font-mono font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 flex items-center space-x-1"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
              <span>HISTORICAL</span>
            </span>
          ) : (
            <span
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className="px-2 py-0.5 text-[10px] uppercase font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center space-x-1"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>HEAD (LIVE)</span>
            </span>
          )}

          {/* Active Commit Hash & Subject */}
          <div className="flex items-center space-x-1.5 max-w-[240px] truncate text-[11px]">
            <GitCommit className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
            <span className="font-mono font-semibold text-[var(--accent-primary)] shrink-0">
              {activeCommit ? activeCommit.shortHash : 'LIVE'}
            </span>
            <span
              className="truncate text-[var(--text-muted)] text-[10px]"
              title={activeCommit ? `${activeCommit.subject} (${activeCommit.author})` : 'Working tree'}
            >
              {activeCommit?.subject || 'Working tree'}
            </span>
          </div>

          {/* Close Transport Bar Strip */}
          {onClose && (
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                onClose();
              }}
              aria-label="Close Timeline Scrubber"
              title="Close Timeline Scrubber Strip"
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
